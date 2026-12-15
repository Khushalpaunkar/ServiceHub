const express = require('express');
const serviceController = require('../controllers/serviceController');

const router = express.Router();

router.get('/', serviceController.list);
router.get('/:id', serviceController.show);

module.exports = router;
