import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { ProductForm } from '../../components/products/ProductForm';
import { AffiliateLinksManager } from '../../components/products/AffiliateLinksManager';
import { Spinner } from '../../components/common/Spinner';
import { productService } from '../../services/productService';
import { affiliateLinkService } from '../../services/affiliateLinkService';
import { categoryService } from '../../services/categoryService';
import { brandService } from '../../services/brandService';
import { getErrorMessage } from '../../services/api';

export const ProductEditorPage = ({ basePath, navItems, badgeLabel, theme }) => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [draftLinks, setDraftLinks] = useState([]);
  const [suggestedLink, setSuggestedLink] = useState(null);

  const { data: catData, isLoading: catsLoading } = useQuery({
    queryKey: ['categories-manage'],
    queryFn: () => categoryService.list({ includeInactive: true }),
  });

  const { data: brandData, isLoading: brandsLoading } = useQuery({
    queryKey: ['brands-manage'],
    queryFn: () => brandService.list({ includeInactive: true }),
  });

  const { data: productData, isLoading: productLoading } = useQuery({
    queryKey: ['product-manage', id],
    queryFn: () => productService.getManagedById(id),
    enabled: isEditing,
  });

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (isEditing) {
        return productService.update(id, payload);
      }
      const created = await productService.create(payload);
      const newProductId = created?.data?.product?._id;
      if (newProductId && draftLinks.length > 0) {
        for (const link of draftLinks) {
          await affiliateLinkService.create({ ...link, productId: newProductId });
        }
      }
      return created;
    },
    onSuccess: (res) => {
      toast.success(res.message || 'Product saved');
      queryClient.invalidateQueries({ queryKey: ['products-manage'] });
      queryClient.invalidateQueries({ queryKey: ['super-admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      if (isEditing) {
        queryClient.invalidateQueries({ queryKey: ['product-manage', id] });
      }
      navigate(basePath);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const isLoading = catsLoading || brandsLoading || (isEditing && productLoading);
  const persistedLinks = productData?.data?.affiliateLinks || [];

  return (
    <DashboardLayout
      title={isEditing ? 'Edit Product' : 'Create Product'}
      subtitle={
        isEditing
          ? 'Update product details, Cloudinary images, affiliate links, and SEO'
          : 'Add a product with images, marketplace offers, and optional URL import'
      }
      badgeLabel={badgeLabel}
      navItems={navItems}
      theme={theme}
    >
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" label="Loading editor..." />
        </div>
      ) : (
        <ProductForm
          key={productData?.data?.product?._id || 'new'}
          initialData={productData?.data?.product || null}
          categories={catData?.data?.categories || []}
          brands={brandData?.data?.brands || []}
          onSubmit={(payload) => saveMutation.mutate(payload)}
          isSubmitting={saveMutation.isPending}
          submitLabel={isEditing ? 'Update Product' : 'Create Product'}
          onCancel={() => navigate(basePath)}
          onSuggestedAffiliateLink={setSuggestedLink}
          affiliateLinksSlot={
            <AffiliateLinksManager
              productId={isEditing ? id : null}
              links={isEditing ? persistedLinks : draftLinks}
              onDraftLinksChange={isEditing ? null : setDraftLinks}
              suggestedLink={suggestedLink}
              onConsumeSuggested={() => setSuggestedLink(null)}
            />
          }
        />
      )}
    </DashboardLayout>
  );
};
