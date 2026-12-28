const router = require('express').Router();
const { getBooks, getBook, addBook, updateBook, deleteBook} = require('../controllers/booksController');
const auth = require('../middleware/auth');

router.get('/', getBooks);
router.get('/:id', getBook);
router.post('/', auth, addBook);
router.patch('/:id', auth, updateBook);
router.delete('/:id', auth, deleteBook);

module.exports = router;
