// Promotional banners on Home (image banners from src/assets). `to` is a key of USER_PATHS.
import banner1 from '../../../assets/Banner1.jpg';
import banner2 from '../../../assets/banner2.jpg';
import banner3 from '../../../assets/banner3.jpg';

export const PROMO_BANNERS = [
  { id: 'herbal', image: banner1, alt: 'Herbal life and knowledge for health', to: 'pharmacy' },
  { id: 'pharmacy', image: banner2, alt: 'Pharmacy practice and patient care', to: 'pharmacy' },
  { id: 'skincare', image: banner3, alt: 'Skincare and self care', to: 'pharmacy' }
];
