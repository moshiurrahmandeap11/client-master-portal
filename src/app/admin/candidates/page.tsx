import { redirect } from 'next/navigation';

export default function AdminCandidatesIndexPage() {
  redirect('/admin?tab=candidate-directory');
}
