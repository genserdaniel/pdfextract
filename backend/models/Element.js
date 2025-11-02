const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Element = sequelize.define('Element', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  pageId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'pages',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  elementType: {
    type: DataTypes.ENUM('paragraph', 'image', 'table', 'heading', 'list', 'logo', 'signature', 'seal', 'handwritten', 'other'),
    allowNull: false
  },
  positionX: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  positionY: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  width: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  height: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  content: {
    type: DataTypes.TEXT('long'),
    allowNull: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  orderIndex: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  metadata: {
    type: DataTypes.JSON,
    allowNull: true
  },
  excluded: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  thumbnailPath: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'elements'
});

module.exports = Element;
