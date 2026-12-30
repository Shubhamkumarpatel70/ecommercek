import { useQuery } from '@tanstack/react-query';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { publicService } from '../services/publicService';

export const PublicLayout = ({ children }) => {
  const { data } = useQuery({
    queryKey: ['public-settings'],
    queryFn: publicService.getPublicSettings,
    staleTime: 5 * 60 * 1000,
  });

  const siteSettings = data?.data?.settings || null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Header siteSettings={siteSettings} />
      <main className="flex-1">{children}</main>
      <Footer siteSettings={siteSettings} />
    </div>
  );
};
