const express = require('express');
const providerController = require('../controllers/providerController');

const router = express.Router();

router.get('/', providerController.list);
router.get('/:id', providerController.show);

module.exports = router;
