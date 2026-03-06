const express = require('express');
const {
  getPublished,
  getAll,
  create,
  update,
  delete: deletePost,
} = require('../controllers/patientCareController');
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();

router.get('/', getPublished);

router.use(protect);
router.use(admin);
router.get('/admin', getAll);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', deletePost);

module.exports = router;
