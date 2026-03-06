const CMSPage = require('../models/CMSPage');

exports.getPage = async (req, res) => {
  const page = await CMSPage.findOne({ slug: req.params.slug }).lean();
  if (!page) {
    return res.status(404).json({ success: false, message: 'Page not found' });
  }
  res.json({ success: true, data: { ...page, id: page._id.toString() } });
};

exports.list = async (req, res) => {
  const pages = await CMSPage.find().sort({ slug: 1 }).lean();
  res.json({ success: true, data: pages.map((p) => ({ ...p, id: p._id.toString() })) });
};

exports.upsert = async (req, res) => {
  const slug = req.body.slug || req.params.slug;
  const { title, data } = req.body;
  if (!slug) {
    return res.status(400).json({ success: false, message: 'slug required' });
  }
  const page = await CMSPage.findOneAndUpdate(
    { slug },
    { slug, title: title || slug, data: data || {} },
    { new: true, upsert: true, runValidators: true }
  );
  res.json({ success: true, data: { id: page._id.toString(), ...page.toObject() } });
};
