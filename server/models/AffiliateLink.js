import mongoose from 'mongoose';
import { isSafeHttpUrl } from '../utils/sanitize.js';

const affiliateLinkSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'Product ID is required'],
      index: true,
    },
    marketplaceName: {
      type: String,
      required: [true, 'Marketplace name is required'],
      trim: true,
      maxlength: [80, 'Marketplace name cannot exceed 80 characters'],
      index: true,
    },
    affiliateUrl: {
      type: String,
      required: [true, 'Affiliate URL is required'],
      trim: true,
      validate: {
        validator: isSafeHttpUrl,
        message: 'Affiliate URL must be a valid http or https URL',
      },
    },
    buttonText: {
      type: String,
      trim: true,
      default: 'View Deal',
      maxlength: [60, 'Button text cannot exceed 60 characters'],
    },
    priceOnMarketplace: {
      type: Number,
      min: 0,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
    clickCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastPriceCheckedAt: {
      type: Date,
      default: null,
    },
    lastPriceSyncStatus: {
      type: String,
      enum: ['', 'OK', 'BLOCKED', 'NO_PRICE_FOUND', 'NO_API_KEY', 'ERROR'],
      default: '',
    },
    lastPriceSyncMessage: {
      type: String,
      default: '',
      maxlength: 300,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

affiliateLinkSchema.index({ productId: 1, isActive: 1, isPrimary: -1 });

export const AffiliateLink = mongoose.model('AffiliateLink', affiliateLinkSchema);
