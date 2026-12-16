import { useContext } from 'react';
import { FeedbackContext } from '@components/ui/feedbackContext';

const noop = () => {};
const fallback = {
  toast: { success: noop, error: noop, info: noop },
  confirm: async ({ message }) => window.confirm(message),
};

/** toast.success('...') / toast.error('...') / toast.info('...') */
export const useToast = () => (useContext(FeedbackContext) || fallback).toast;

/** const ok = await confirm({ title, message, confirmLabel, tone: 'danger' }) */
export const useConfirm = () => (useContext(FeedbackContext) || fallback).confirm;
