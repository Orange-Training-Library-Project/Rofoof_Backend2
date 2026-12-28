const router = require('express').Router();
const c = require('../controllers/shelvesController');
const auth = require('../middleware/auth');

router.use(auth);
router.get('/', c.getShelf);
router.get('/:id', c.getShelfItem);
router.post('/', c.addToShelf);
router.patch('/:id', c.updateShelfItem);
router.delete('/:id', c.removeFromShelf);
router.delete('/', c.clearShelf);
module.exports = router;