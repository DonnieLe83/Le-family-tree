import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

const vi = {
  tree: 'Cây',
  list: 'Danh sách',
  add: 'Thêm người',
  more: 'Tùy chọn',
  menu: 'Menu',
  language: 'Ngôn ngữ',
  brandKicker: 'Gia phả',
  brandTitle: 'Họ Lê',
  peopleCount: 'người',
  genCount: 'đời',
  fit: 'Vừa cả cây',
  me: 'Tôi',
  zoomIn: 'Phóng to',
  zoomOut: 'Thu nhỏ',
  hint: 'Kéo để di chuyển, chụm hai ngón để phóng. Chạm một người để mở hồ sơ. Người lớn hơn đứng bên trái khi đã biết thứ tự.',
  dismiss: 'Đóng gợi ý',
  search: 'Tìm theo tên',
  noResults: 'Không thấy ai khớp.',
  loading: 'Đang mở gia phả…',
  loadError: 'Không mở được gia phả.',
  retry: 'Thử lại',
  edit: 'Sửa',
  delete: 'Xóa',
  save: 'Lưu',
  cancel: 'Hủy',
  close: 'Đóng',
  notes: 'Ghi chú',
  noNotes: 'Chưa có ghi chú.',
  spouses: 'Vợ / chồng',
  parents: 'Cha mẹ',
  children: 'Con',
  none: 'Chưa ghi',
  nameUnknown: 'Tên chưa rõ',
  family: 'Họ',
  addParent: 'Thêm cha/mẹ',
  addSpouse: 'Thêm vợ/chồng',
  addChild: 'Thêm con',
  setMe: 'Xem họ từ người này',
  viewingFrom: 'Đang nhìn từ người này',
  editPerson: 'Sửa hồ sơ',
  newPerson: 'Thêm người',
  givenName: 'Tên gọi',
  familyName: 'Họ',
  gender: 'Giới',
  male: 'Nam',
  female: 'Nữ',
  unknown: 'Chưa rõ',
  birthYear: 'Năm sinh',
  deathYear: 'Năm mất',
  birthOrder: 'Số thứ',
  birthOrderHelp:
    'Theo tục miền Nam, con trưởng thường là thứ 2, người kế là thứ 3. Số này hiện trong tên: Ông 2, Chú 7.',
  eldestNote: 'Thứ 2 — con trưởng theo tục miền Nam (không gọi là thứ 1).',
  orderNote: 'Số thứ {n} theo cách gọi miền Nam.',
  ageOrder: 'Mốc tuổi trong anh em',
  ageOrderHelp:
    'Không hiện trên thẻ. Số nhỏ hơn nghĩa là sinh trước, để phân biệt bác và chú khi chưa có năm sinh.',
  displayOrder: 'Thứ tự trên cây',
  displayOrderHelp: 'Số nhỏ hơn đứng bên trái. Chỉ để sắp xếp, không phải số thứ.',
  honorific: 'Cách gọi cố định',
  honorificAuto: 'Tự tính theo người đang nhìn',
  placeholder: 'Chỗ trống — tên chưa chắc',
  placeholderBadge: 'Chỗ trống',
  photo: 'Ảnh',
  choosePhoto: 'Chọn ảnh',
  removePhoto: 'Xóa ảnh',
  photoTooBig: 'Ảnh còn quá lớn sau khi thu nhỏ. Hãy chọn ảnh khác.',
  linkExisting: 'Gắn người có sẵn',
  unlink: 'Bỏ',
  pickPerson: 'Chọn người',
  pickHelp: 'Chọn người đã có trong gia phả. Muốn tạo người mới, hãy lưu rồi dùng Thêm con, Thêm cha/mẹ hoặc Thêm vợ/chồng trên hồ sơ.',
  noOneToLink: 'Không còn ai để gắn.',
  relationships: 'Quan hệ',
  cycleError: 'Không lưu được vì quan hệ này tạo thành vòng.',
  duplicateError: 'Quan hệ này đã có.',
  invalidError: 'Một vài mục chưa hợp lệ.',
  genericError: 'Chưa lưu được. Hãy thử lại.',
  confirmDeleteTitle: 'Xóa người này?',
  confirmDeleteBody: 'Người này và các mối quan hệ của họ sẽ bị xóa khỏi gia phả.',
  confirmResetTitle: 'Khôi phục dữ liệu mẫu?',
  confirmResetBody: 'Mọi sửa đổi sẽ được thay bằng gia phả mẫu họ Lê.',
  confirmImportTitle: 'Thay gia phả bằng tệp này?',
  confirmImportBody: 'Dữ liệu hiện tại sẽ bị thay thế.',
  exportJson: 'Xuất JSON',
  importJson: 'Nhập JSON',
  restore: 'Khôi phục dữ liệu mẫu',
  assumptions: 'Giả định của dữ liệu mẫu',
  assumptionsIntro:
    'Những điểm dưới đây là giả định lúc tạo dữ liệu mẫu. Sửa trực tiếp trên từng hồ sơ khi biết thêm.',
  install: 'Cài ứng dụng',
  installHelp: 'Trên điện thoại, mở menu trình duyệt và chọn Thêm vào Màn hình chính.',
  back: 'Quay lại',
  born: 'Sinh',
  died: 'Mất',
  deleteOk: 'Xóa',
  resetOk: 'Khôi phục',
  importOk: 'Thay thế',
  empty: 'Gia phả chưa có ai.',
  treeLabel: 'Cây gia phả họ Lê',
  gen: 'Đời',
  saving: 'Đang lưu…',
  badNumber: 'Năm và số thứ cần là số nguyên.',
  h_ong: 'Ông',
  h_ba2: 'Bà',
  h_bac: 'Bác',
  h_chu: 'Chú',
  h_co: 'Cô',
  h_cau: 'Cậu',
  h_di: 'Dì',
  h_ba: 'Ba',
  h_ma: 'Má',
  h_anh: 'Anh',
  h_chi: 'Chị',
  h_em: 'Em',
  h_thim: 'Thím',
  h_mo: 'Mợ',
  h_duong: 'Dượng',
}

const en: typeof vi = {
  tree: 'Tree',
  list: 'People',
  add: 'Add person',
  more: 'Options',
  menu: 'Menu',
  language: 'Language',
  brandKicker: 'Family register',
  brandTitle: 'The Lê family',
  peopleCount: 'people',
  genCount: 'generations',
  fit: 'Fit tree',
  me: 'Me',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  hint: 'Drag to pan, pinch to zoom. Tap a person to open their profile. Older siblings sit to the left once order is known.',
  dismiss: 'Dismiss tip',
  search: 'Search by name',
  noResults: 'No one matches.',
  loading: 'Opening the register…',
  loadError: 'The register could not be opened.',
  retry: 'Try again',
  edit: 'Edit',
  delete: 'Delete',
  save: 'Save',
  cancel: 'Cancel',
  close: 'Close',
  notes: 'Notes',
  noNotes: 'No notes yet.',
  spouses: 'Spouse',
  parents: 'Parents',
  children: 'Children',
  none: 'None yet',
  nameUnknown: 'Name unknown',
  family: 'Family',
  addParent: 'Add parent',
  addSpouse: 'Add spouse',
  addChild: 'Add child',
  setMe: 'View the family from this person',
  viewingFrom: 'Currently viewing from this person',
  editPerson: 'Edit profile',
  newPerson: 'Add person',
  givenName: 'Given name',
  familyName: 'Family name',
  gender: 'Gender',
  male: 'Male',
  female: 'Female',
  unknown: 'Unknown',
  birthYear: 'Birth year',
  deathYear: 'Death year',
  birthOrder: 'Calling number',
  birthOrderHelp:
    'In southern custom the eldest child is usually thứ 2, the next is thứ 3. The number appears in the name: Ông 2, Chú 7.',
  eldestNote: 'Thứ 2 — the eldest, in the southern custom that does not use thứ 1.',
  orderNote: 'Calling number {n}, in the southern style.',
  ageOrder: 'Sibling age rank',
  ageOrderHelp:
    'Hidden on the card. A smaller number means born earlier, so the tree can tell bác from chú before birth years are known.',
  displayOrder: 'Order on the tree',
  displayOrderHelp: 'A smaller number sits further left. This only sorts the row; it is not the calling number.',
  honorific: 'Fixed form of address',
  honorificAuto: 'Calculate from the person you are viewing as',
  placeholder: 'Placeholder — name not confirmed',
  placeholderBadge: 'Placeholder',
  photo: 'Photo',
  choosePhoto: 'Choose photo',
  removePhoto: 'Remove photo',
  photoTooBig: 'That photo is still too large after resizing. Please choose another.',
  linkExisting: 'Link someone already here',
  unlink: 'Remove',
  pickPerson: 'Choose a person',
  pickHelp:
    'Choose someone already in the register. To create a new person, save first, then use Add child, Add parent, or Add spouse on their profile.',
  noOneToLink: 'No one left to link.',
  relationships: 'Relationships',
  cycleError: 'That link was not saved because it would make a loop.',
  duplicateError: 'That relationship already exists.',
  invalidError: 'Some fields are not valid.',
  genericError: 'Could not save. Please try again.',
  confirmDeleteTitle: 'Delete this person?',
  confirmDeleteBody: 'This person and their relationships will be removed from the register.',
  confirmResetTitle: 'Restore the sample register?',
  confirmResetBody: 'Every edit will be replaced by the sample Lê family.',
  confirmImportTitle: 'Replace the register with this file?',
  confirmImportBody: 'The current register will be replaced.',
  exportJson: 'Export JSON',
  importJson: 'Import JSON',
  restore: 'Restore sample data',
  assumptions: 'Assumptions in the sample',
  assumptionsIntro:
    'These were assumptions when the sample was created. Edit any profile when you know more.',
  install: 'Install app',
  installHelp: 'On a phone, open the browser menu and choose Add to Home Screen.',
  back: 'Back',
  born: 'Born',
  died: 'Died',
  deleteOk: 'Delete',
  resetOk: 'Restore',
  importOk: 'Replace',
  empty: 'The register is empty.',
  treeLabel: 'Lê family tree',
  gen: 'Gen',
  saving: 'Saving…',
  badNumber: 'Years and numbers need to be whole numbers.',
  h_ong: 'Ông — grandfather / great-uncle',
  h_ba2: 'Bà — grandmother / great-aunt',
  h_bac: 'Bác — parent’s older sibling',
  h_chu: 'Chú — father’s younger brother',
  h_co: 'Cô — father’s younger sister',
  h_cau: 'Cậu — mother’s brother',
  h_di: 'Dì — mother’s sister',
  h_ba: 'Ba — father',
  h_ma: 'Má — mother',
  h_anh: 'Anh — older brother',
  h_chi: 'Chị — older sister',
  h_em: 'Em — younger sibling',
  h_thim: 'Thím — uncle’s wife',
  h_mo: 'Mợ — maternal uncle’s wife',
  h_duong: 'Dượng — aunt’s husband',
}

const assumptions = {
  vi: [
    'Ông cố có 10 người con. Con trưởng là thứ 2 (Phấn), nên người út là thứ 11. Ông 3 đến Ông 11 chưa rõ tên và đang giả định là con trai, họ Lê.',
    'Ông 2 Phấn có 4 người con còn sống được ghi: Ba, Chú 7, Chú Khả và Chú Chính. Chỉ Chú 7 có số 7. Ba được xếp là anh vì các em được gọi là Chú, không phải Bác.',
    'Phú, Trinh, Nguyệt và Hà được giả định là vợ. Họ của họ chưa rõ. Tên Trinh giữ nguyên vì chưa rõ dấu.',
    'Ba có 5 người con. Đã rõ Tuấn và Cường; ba người còn lại là chỗ trống. Cường được giả định là một trong năm. Tuấn đang xếp trước Cường vì được kể trước — thứ tự thật chưa rõ.',
    'Tuấn và Hà có hai con trai, Lê Ân và Lê Thái Ân. Ai lớn hơn chưa được xác nhận.',
    'Chưa có năm sinh nào, vì chưa được cung cấp.',
  ],
  en: [
    'Ông cố has 10 children. The eldest is thứ 2 (Phấn), so the youngest is thứ 11. Ông 3 through Ông 11 are unnamed and assumed to be sons named Lê.',
    'Ông 2 Phấn has four living children recorded: Ba, Chú 7, Chú Khả, and Chú Chính. Only Chú 7 has the number 7. Ba is treated as their older brother because they are called Chú, not Bác.',
    'Phú, Trinh, Nguyệt, and Hà are assumed to be wives. Their family names are unknown. Trinh is spelled without an added tone mark.',
    'Ba has five children. Tuấn and Cường are known; the other three are placeholders. Cường is assumed to be one of the five. Tuấn is listed before Cường because he was named first — the real order is unknown.',
    'Tuấn and Hà have two sons, Lê Ân and Lê Thái Ân. Who is older is unconfirmed.',
    'No birth years are filled in, because none were provided.',
  ],
}

export type Lang = 'vi' | 'en'
export type CopyKey = keyof typeof vi

type I18nValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  t: (key: CopyKey) => string
  assumptions: string[]
}

const I18nContext = createContext<I18nValue | null>(null)
const STORAGE_KEY = 'le-giapha-lang'

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === 'en' ? 'en' : 'vi'
  })

  const setLang = (next: Lang) => {
    localStorage.setItem(STORAGE_KEY, next)
    setLangState(next)
  }

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const value = useMemo<I18nValue>(() => {
    const table = lang === 'en' ? en : vi
    return {
      lang,
      setLang,
      t: (key) => table[key],
      assumptions: assumptions[lang],
    }
  }, [lang])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n outside provider')
  return value
}

export const HONORIFIC_LABEL: Record<string, CopyKey> = {
  ông: 'h_ong',
  bà: 'h_ba2',
  bác: 'h_bac',
  chú: 'h_chu',
  cô: 'h_co',
  cậu: 'h_cau',
  dì: 'h_di',
  ba: 'h_ba',
  má: 'h_ma',
  anh: 'h_anh',
  chị: 'h_chi',
  em: 'h_em',
  thím: 'h_thim',
  mợ: 'h_mo',
  dượng: 'h_duong',
}
