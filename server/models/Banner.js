import mongoose from 'mongoose';
import { BANNER_PLACEMENTS } from '../config/constants.js';

const bannerSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Banner title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    subtitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Subtitle cannot exceed 400 characters'],
    },
    image: {
      url: { type: String, required: [true, 'Banner image URL is required'], trim: true },
      publicId: { type: String, default: '' },
    },
    ctaText: {
      type: String,
      trim: true,
      default: 'Explore Deals',
      maxlength: 60,
    },
    ctaUrl: {
      type: String,
      trim: true,
      default: '/products',
      maxlength: 300,
    },
    placement: {
      type: String,
      enum: Object.values(BANNER_PLACEMENTS),
      default: BANNER_PLACEMENTS.HERO,
      index: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    startDate: {
      type: Date,
      default: null,
    },
    endDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

bannerSchema.index({ placement: 1, isActive: 1, sortOrder: 1 });

export const Banner = mongoose.model('Banner', bannerSchema);
