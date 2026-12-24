import { toast } from 'react-toastify'

export function notifySuccess(message: string): void {
  if (message.trim()) toast.success(message)
}

export function notifyError(message: string): void {
  if (message.trim()) toast.error(message)
}

export function notifyWarning(message: string): void {
  if (message.trim()) toast.warning(message)
}

export function notifyInfo(message: string): void {
  if (message.trim()) toast.info(message)
}
