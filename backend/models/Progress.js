const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Progress = sequelize.define('Progress', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  fileId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: {
      model: 'files',
      key: 'id'
    },
    onDelete: 'CASCADE'
  },
  stage: {
    type: DataTypes.ENUM('uploading', 'converting', 'detecting', 'extracting', 'complete', 'error'),
    defaultValue: 'uploading'
  },
  progress: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    validate: {
      min: 0,
      max: 100
    }
  },
  currentPage: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  totalPages: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  message: {
    type: DataTypes.STRING,
    allowNull: true
  }
}, {
  timestamps: true,
  tableName: 'progress'
});

module.exports = Progress;
