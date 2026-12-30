import mongoose from 'mongoose';

const productViewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    anonymousSessionId: {
      type: String,
      default: '',
      index: true,
    },
    viewedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: false,
  }
);

productViewSchema.index({ productId: 1, viewedAt: -1 });

export const ProductView = mongoose.model('ProductView', productViewSchema);
