const categoryService = require("../services/category.service");

async function getCategories(req, res, next) {
  try {
    const result = await categoryService.getCategories(req.query);

    return res.status(200).json({
      status: "success",
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

async function getCategoryById(req, res, next) {
  try {
    const category = await categoryService.getCategoryById(req.params.id);

    return res.status(200).json({
      status: "success",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const category = await categoryService.createCategory(req.body);

    return res.status(201).json({
      status: "success",
      message: "Category created successfully",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const category = await categoryService.updateCategory(
      req.params.id,
      req.body,
    );

    return res.status(200).json({
      status: "success",
      message: "Category updated successfully",
      data: { category },
    });
  } catch (error) {
    next(error);
  }
}

async function deleteCategory(req, res, next) {
  try {
    await categoryService.deleteCategory(req.params.id);

    return res.status(200).json({
      status: "success",
      message: "Category deactivated successfully",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
