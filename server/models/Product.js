import mongoose from 'mongoose';
import { PRODUCT_STATUS } from '../config/constants.js';
import { generateSlug } from '../utils/slug.js';

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '' },
    alt: { type: String, default: '', trim: true },
    isPrimary: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

const specificationSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 100 },
    value: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Short description cannot exceed 500 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [15000, 'Description cannot exceed 15000 characters'],
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
      index: true,
    },
    subcategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
      index: true,
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Brand',
      default: null,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
      maxlength: 5,
    },
    regularPrice: {
      type: Number,
      min: [0, 'Regular price cannot be negative'],
      default: null,
    },
    currentPrice: {
      type: Number,
      min: [0, 'Current price cannot be negative'],
      default: null,
    },
    discountPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    specifications: {
      type: [specificationSchema],
      default: [],
    },
    highlights: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.DRAFT,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
      maxlength: 1000,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    publishedAt: {
      type: Date,
      default: null,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    clickCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    seo: {
      title: { type: String, trim: true, default: '', maxlength: 160 },
      description: { type: String, trim: true, default: '', maxlength: 320 },
      keywords: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre('validate', function preValidate(next) {
  if (!this.slug && this.title) {
    this.slug = generateSlug(this.title);
  }
  // Only calculate discount when both regularPrice and currentPrice are provided and regularPrice > currentPrice
  if (
    typeof this.regularPrice === 'number' &&
    typeof this.currentPrice === 'number' &&
    this.regularPrice > 0 &&
    this.currentPrice >= 0 &&
    this.regularPrice > this.currentPrice
  ) {
    this.discountPercentage = Math.round(
      ((this.regularPrice - this.currentPrice) / this.regularPrice) * 100
    );
  } else {
    this.discountPercentage = 0;
  }

  // Ensure exactly one primary image when images exist
  if (this.images && this.images.length > 0 && !this.images.some((img) => img.isPrimary)) {
    this.images[0].isPrimary = true;
  }

  next();
});

productSchema.index({ status: 1, publishedAt: -1 });
productSchema.index({ status: 1, isFeatured: 1 });
productSchema.index({ status: 1, viewCount: -1, clickCount: -1 });
productSchema.index({ status: 1, currentPrice: 1 });
productSchema.index({ status: 1, discountPercentage: -1 });
productSchema.index(
  { title: 'text', shortDescription: 'text', description: 'text', tags: 'text' },
  { weights: { title: 10, tags: 6, shortDescription: 4, description: 1 } }
);

export const Product = mongoose.model('Product', productSchema);
