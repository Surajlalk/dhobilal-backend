const express = require("express");
const router = express.Router();

const {
  createBranch,
  getBranches,
  getBranch,
  updateBranch,
  deleteBranch,
} = require("../controllers/branchController");

router.post("/", createBranch);
router.get("/", getBranches);
router.get("/:id", getBranch);
router.put("/:id", updateBranch);
router.delete("/:id", deleteBranch);

module.exports = router;
