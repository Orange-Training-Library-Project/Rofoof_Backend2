const db = require('../config/firebase');

// كل الكتب + بحث + فلترة
const getBooks = async (req, res) => {
  const snapshot = await db.ref('books').once('value');
  let books = Object.entries(snapshot.val() || {})
    .map(([id, book]) => ({ id, ...book }));

  const { search, category } = req.query;
  if (category) {
    books = books.filter((b) => b.category === category);
  }
  if (search) {
    books = books.filter((b) =>
      b.title.includes(search) || b.author.includes(search));
  }
  res.json(books);
};
const getBook = async (req, res) => {
  const snapshot = await db.ref(`books/${req.params.id}`).once('value');
  if (!snapshot.exists()) {
    return res.status(404).json({ message: 'Book not found' });
  }
  res.json({ id: req.params.id, ...snapshot.val() });
};
const jwt = require('jsonwebtoken');

const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
};
const addBook = async (req, res) => {
  const { title, author } = req.body || {};
  if (!title || !author) {
    return res.status(400).json({ message: 'title and author are required' });
  }
  const book = {
    ...req.body,
    createdBy: req.user.userId || req.user.id,
    createdAt: Date.now(),
  };
  const ref = await db.ref('books').push(book);
  res.status(201).json({ id: ref.key, ...book });
};
module.exports = auth;
const updateBook = async (req, res) => {
  const ref = db.ref(`books/${req.params.id}`);
  const snapshot = await ref.once('value');
  if (!snapshot.exists()) {
    return res.status(404).json({ message: 'Book not found' });
  }
  if (snapshot.val().createdBy !== (req.user.userId || req.user.id)) {
    return res.status(403).json({ message: 'Not allowed' });
  }
  const { createdBy, createdAt, id, ...changes } = req.body || {};
  if (changes.title === '' || changes.title === null ||
      changes.author === '' || changes.author === null) {
    return res.status(400).json({ message: 'title and author cannot be empty' });
  }
  await ref.update(changes);
  res.json({ id: req.params.id, ...snapshot.val(), ...changes });
};

const deleteBook = async (req, res) => {
  const ref = db.ref(`books/${req.params.id}`);
  const snapshot = await ref.once('value');
  if (!snapshot.exists()) {
    return res.status(404).json({ message: 'Book not found' });
  }
  if (snapshot.val().createdBy !== (req.user.userId || req.user.id)) {
    return res.status(403).json({ message: 'Not allowed' });
  }
  await ref.remove();
  res.json({ message: 'Book deleted' });
};
module.exports = { getBooks, getBook, addBook, updateBook,deleteBook};