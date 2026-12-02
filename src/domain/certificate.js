"use strict";
const CODE_PATTERN = /^AV-[A-Z2-9]{5}-[A-Z2-9]{5}$/;
const isValidCode = (code) => CODE_PATTERN.test(code);
module.exports = { CODE_PATTERN, isValidCode };
