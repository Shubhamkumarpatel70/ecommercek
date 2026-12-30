import mongoose from 'mongoose';
import { DEVICE_CATEGORIES } from '../config/constants.js';

const affiliateClickSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    affiliateLinkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AffiliateLink',
      required: true,
      index: true,
    },
    marketplaceName: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    clickedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    anonymousSessionId: {
      type: String,
      default: '',
      index: true,
    },
    referrer: {
      type: String,
      default: '',
      maxlength: 500,
    },
    deviceCategory: {
      type: String,
      enum: Object.values(DEVICE_CATEGORIES),
      default: DEVICE_CATEGORIES.OTHER,
    },
  },
  {
    timestamps: false,
  }
);

affiliateClickSchema.index({ productId: 1, clickedAt: -1 });
affiliateClickSchema.index({ marketplaceName: 1, clickedAt: -1 });

export const AffiliateClick = mongoose.model('AffiliateClick', affiliateClickSchema);
