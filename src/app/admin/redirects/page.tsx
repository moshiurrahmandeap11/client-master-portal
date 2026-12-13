import { redirect } from 'next/navigation';

export default function AdminRedirectsIndexPage() {
  redirect('/admin?tab=redirects');
}
