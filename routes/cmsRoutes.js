const express = require('express');
const { getPage, list, upsert } = require('../controllers/cmsController');
const { protect } = require('../middlewares/authMiddleware');
const { admin } = require('../middlewares/adminMiddleware');

const router = express.Router();

router.get('/pages', list);
router.get('/pages/:slug', getPage);

router.use(protect);
router.use(admin);
router.post('/pages', upsert);
router.put('/pages/:slug', upsert);

module.exports = router;
