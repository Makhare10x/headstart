import { notFound } from 'next/navigation';

/** Every address no other page matches, so it gets the 404 page in the learner's language. */
export default function CatchAll() {
  notFound();
}
