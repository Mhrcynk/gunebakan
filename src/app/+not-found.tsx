import { Missing } from '@/components/Gone';
import { iki } from '../../ortak/dil';

export default function NotFound() {
  return <Missing title={iki('Böyle bir sayfa yok', 'There’s no such page')} body={iki('Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.', 'The address may be mistyped, or the page may have been removed.')} />;
}
