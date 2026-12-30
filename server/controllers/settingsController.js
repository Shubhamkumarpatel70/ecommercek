import { WebsiteSettings } from '../models/index.js';
import { logAdminActivity } from '../services/activityLogService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const getOrCreateSettings = async () => {
  let doc = await WebsiteSettings.findOne({ singletonKey: 'DEFAULT' });
  if (!doc) {
    doc = await WebsiteSettings.create({ singletonKey: 'DEFAULT' });
  }
  return doc;
};

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await getOrCreateSettings();
  return sendSuccess(res, {
    message: 'Website settings fetched',
    data: { settings },
  });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();

  const scalarFields = [
    'siteName',
    'siteDescription',
    'primaryColor',
    'secondaryColor',
    'contactEmail',
    'contactPhone',
    'contactAddress',
    'affiliateDisclosure',
    'requireAdminApproval',
  ];

  scalarFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      settings[field] = req.body[field];
    }
  });

  if (req.body.logo !== undefined) settings.logo = req.body.logo;
  if (req.body.favicon !== undefined) settings.favicon = req.body.favicon;
  if (req.body.faqItems !== undefined) settings.faqItems = req.body.faqItems;

  const nestedObjects = [
    'socialLinks',
    'footerContent',
    'navigationMenus',
    'policyPages',
    'seoDefaults',
    'homepageSections',
  ];

  nestedObjects.forEach((key) => {
    if (req.body[key] && typeof req.body[key] === 'object') {
      const current = settings[key]?.toObject ? settings[key].toObject() : settings[key] || {};
      settings[key] = { ...current, ...req.body[key] };
    }
  });

  await settings.save();

  await logAdminActivity({
    req,
    action: 'SETTINGS_UPDATED',
    entityType: 'SETTINGS',
    entityId: settings._id,
    description: `Updated website settings (${Object.keys(req.body).join(', ')})`,
  });

  return sendSuccess(res, {
    message: 'Website settings saved successfully',
    data: { settings },
  });
});
