/* eslint-disable react-refresh/only-export-components */
import Swal from 'sweetalert2'
import 'sweetalert2/dist/sweetalert2.min.css'

const themedSwal = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  customClass: {
    popup:
      '!rounded-[24px] !border !border-[#e3eceb] !bg-white !p-6 !shadow-[0_20px_50px_rgba(15,23,42,0.18)] !font-sans',
    title: '!text-[19px] !font-bold !text-slate-900 !pt-2',
    htmlContainer: '!text-[13.5px] !leading-[1.5] !text-slate-500',
    actions: '!mt-5 !gap-2.5',
    confirmButton:
      'cursor-pointer rounded-full border border-[#0f766e] bg-[linear-gradient(135deg,#90d5d0,#67bdb7)] px-6 py-2 text-[13.5px] font-semibold text-[#0b2e2c] shadow-xs transition-[filter] hover:brightness-97 focus:outline-none',
    cancelButton:
      'cursor-pointer rounded-full border border-[#d3e2e0] bg-white px-5 py-2 text-[13.5px] font-semibold text-slate-700 hover:bg-[#f5faf9] focus:outline-none',
  },
})

/**
 * Common SweetAlert2 wrapper themed for Ledgerline.
 */
export const sweetAlert = {
  fire(options = {}) {
    return themedSwal.fire(options)
  },
  success(title, text = '') {
    return themedSwal.fire({
      icon: 'success',
      iconColor: '#0f766e',
      title,
      text,
      confirmButtonText: 'OK',
    })
  },
  error(title, text = '') {
    return themedSwal.fire({
      icon: 'error',
      iconColor: '#e11d48',
      title,
      text,
      confirmButtonText: 'OK',
    })
  },
  warning(title, text = '') {
    return themedSwal.fire({
      icon: 'warning',
      iconColor: '#d97706',
      title,
      text,
      confirmButtonText: 'OK',
    })
  },
  confirm(title, text = '', confirmButtonText = 'Confirm', options = {}) {
    return themedSwal.fire({
      icon: options.icon || 'warning',
      iconColor: options.iconColor || '#e11d48',
      title,
      text,
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: options.cancelButtonText || 'Cancel',
    })
  },
}

export { Swal }
