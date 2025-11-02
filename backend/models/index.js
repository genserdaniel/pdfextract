const File = require('./File');
const Page = require('./Page');
const Element = require('./Element');
const Progress = require('./Progress');

// Definir relaciones
File.hasMany(Page, { foreignKey: 'fileId', as: 'pages', onDelete: 'CASCADE' });
Page.belongsTo(File, { foreignKey: 'fileId', as: 'file' });

Page.hasMany(Element, { foreignKey: 'pageId', as: 'elements', onDelete: 'CASCADE' });
Element.belongsTo(Page, { foreignKey: 'pageId', as: 'page' });

File.hasOne(Progress, { foreignKey: 'fileId', as: 'progress', onDelete: 'CASCADE' });
Progress.belongsTo(File, { foreignKey: 'fileId', as: 'file' });

module.exports = {
  File,
  Page,
  Element,
  Progress
};
