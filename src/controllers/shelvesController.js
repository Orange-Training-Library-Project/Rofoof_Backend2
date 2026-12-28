const db = require('../config/firebase');

const STATUSES = ['want_to_read', 'reading', 'read'];
const userId = (req) => req.user.userId || req.user.id;
const validRating = (r) => Number.isInteger(r) && r >= 1 && r <= 5;

const findMine = async (req, res) => {
  const ref = db.ref(`userBooks/${req.params.id}`);
  const item = (await ref.once('value')).val();
  if (!item || item.userId !== userId(req)) {
    res.status(404).json({ message: 'Not found' });
    return null;
  }
  return { ref, item };
};

const getShelf = async (req, res) => {
  const snapshot = await db.ref('userBooks')
    .orderByChild('userId').equalTo(userId(req)).once('value');
  let items = Object.entries(snapshot.val() || {})
    .map(([id, item]) => ({ id, ...item }));
  if (req.query.status) {
    items = items.filter((i) => i.status === req.query.status);
  }
  res.json(items);
};

const getShelfItem = async (req, res) => {
  const found = await findMine(req, res);
  if (found) res.json({ id: req.params.id, ...found.item });
};

const addToShelf = async (req, res) => {
  const { bookId, status } = req.body || {};
  if (!bookId || !STATUSES.includes(status)) {
    return res.status(400).json({ message: 'bookId and valid status required' });
  }
  if (!(await db.ref(`books/${bookId}`).once('value')).exists()) {
    return res.status(404).json({ message: 'Book not found' });
  }
  const id = `${userId(req)}_${bookId}`;
  const ref = db.ref(`userBooks/${id}`);
  if ((await ref.once('value')).exists()) {
    return res.status(409).json({ message: 'Already on your shelf' });
  }
  const item = { userId: userId(req), bookId, status, addedAt: Date.now() };
  if (status === 'read') item.finishedAt = Date.now();
  await ref.set(item);
  res.status(201).json({ id, ...item });
};

const updateShelfItem = async (req, res) => {
  const found = await findMine(req, res);
  if (!found) return;
  const { rating, review } = req.body || {};
  const status = req.body?.status || found.item.status;
  if (!STATUSES.includes(status)) {
    return res.status(400).json({ message: 'Invalid status' });
  }
  if (rating !== undefined && (status !== 'read' || !validRating(rating))) {
    return res.status(400).json({ message: 'Rating is 1-5, for read books only' });
  }
  const changes = { status };
  if (review !== undefined) changes.review = review;
  if (status === 'read') {
    changes.finishedAt = found.item.finishedAt || Date.now();
    if (rating !== undefined) changes.rating = rating;
  } else {
    changes.finishedAt = null;
    changes.rating = null;
  }
  await found.ref.update(changes);
  const after = (await found.ref.once('value')).val();
  res.json({ id: req.params.id, ...after });
};

const removeFromShelf = async (req, res) => {
  const found = await findMine(req, res);
  if (!found) return;
  await found.ref.remove();
  res.json({ message: 'Removed' });
};
const clearShelf = async (req, res) => {
  const ref = db.ref('userBooks');
  const snapshot = await ref.orderByChild('userId')
    .equalTo(userId(req)).once('value');
  const updates = {};
  snapshot.forEach((child) => { updates[child.key] = null; });
  if (snapshot.exists()) await ref.update(updates);
  res.json({ message: 'Shelf cleared' });
};
module.exports = { getShelf, getShelfItem, addToShelf, updateShelfItem, removeFromShelf,clearShelf };