const express = require('express');
const {
  list,
  getById,
  create,
  update,
  delete: deleteEdu,
  enroll,
  myEnrollments,
  checkEnrolled,
  updateAccess,
  getEnrollments,
} = require('../controllers/educationController');
const { protect, optionalAuth } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();

router.get('/', optionalAuth, list);
router.get('/enrollments/all', protect, admin, getEnrollments);
router.get('/my/enrollments', protect, myEnrollments);
router.get('/:id/check-enrolled', protect, checkEnrolled);
router.get('/:id', optionalAuth, getById);

router.use(protect);
router.post('/enroll', enroll);
router.patch('/:id/access', updateAccess);

router.use(admin);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', deleteEdu);

module.exports = router;
