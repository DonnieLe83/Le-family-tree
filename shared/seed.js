/**
 * Sample register for họ Lê, from the owner's notes.
 * Unknown names stay blank so the tree can show a calling title ("Ông 3", "Ba")
 * and the owner can fill them in. Assumptions are written on each person.
 *
 * Southern birth-order custom: the eldest child is thứ 2, the next is thứ 3,
 * and so on. Ten children of ông cố are therefore numbered 2 through 11.
 */

function note(vi, en) {
  return `${vi}\n${en}`
}

function blank(partial) {
  return {
    givenName: '',
    familyName: '',
    gender: 'unknown',
    birthYear: null,
    deathYear: null,
    birthOrder: null,
    ageOrder: null,
    displayOrder: null,
    honorific: null,
    notes: '',
    placeholder: false,
    photo: null,
    ...partial,
  }
}

export function buildSeed() {
  const people = []
  const relationships = []
  let relN = 1
  const rel = (type, a, b) => {
    relationships.push({ id: `r${relN++}`, type, a, b })
  }

  people.push(
    blank({
      id: 'ong-co',
      gender: 'male',
      familyName: 'Lê',
      placeholder: true,
      displayOrder: 1,
      notes: note(
        'Ông cố của Cường. Tên chưa rõ. Giả định có 10 người con, tạm ghi là con trai họ Lê. Con trưởng là thứ 2 theo tục miền Nam, nên 10 người con được đánh số 2 đến 11. Nếu gia đình đếm khác, hãy sửa số thứ.',
        "Cuong's great-grandfather. Name unknown. Assumed to have 10 children, recorded as sons named Lê until corrected. In southern custom the eldest is thứ 2, so the 10 children are numbered 2 through 11. Edit the numbers if the family counts differently.",
      ),
    }),
  )

  for (let order = 2; order <= 11; order += 1) {
    const id = `ong-${String(order).padStart(2, '0')}`
    if (order === 2) {
      people.push(
        blank({
          id,
          givenName: 'Phấn',
          familyName: 'Lê',
          gender: 'male',
          birthOrder: 2,
          displayOrder: 2,
          notes: note(
            'Ông nội của Cường, con trưởng của ông cố. Đang ghi 4 người con còn sống: Ba, Chú 7, Chú Khả, Chú Chính. Cách gọi Chú 7 gợi ý có thể còn anh chị em chưa được ghi.',
            "Cuong's paternal grandfather and the eldest child of his great-grandfather. Four living children are recorded: Ba, Chú 7, Chú Khả, and Chú Chính. The name Chú 7 suggests other siblings may be missing.",
          ),
        }),
      )
    } else {
      people.push(
        blank({
          id,
          familyName: 'Lê',
          gender: 'male',
          birthOrder: order,
          displayOrder: order,
          placeholder: true,
          notes: note(
            order === 11
              ? 'Tên chưa rõ. Đây là người con thứ 10, gọi là thứ 11 vì con trưởng là thứ 2. Giả định là con trai.'
              : 'Tên chưa rõ. Giả định là con trai, em của Ông 2 Phấn.',
            order === 11
              ? 'Name unknown. This is the 10th child, called thứ 11 because the eldest is thứ 2. Assumed a son.'
              : 'Name unknown. Assumed a younger son of ông cố, after Ông 2 Phấn.',
          ),
        }),
      )
    }
    rel('parent', 'ong-co', id)
  }

  people.push(
    blank({
      id: 'ba',
      familyName: 'Lê',
      gender: 'male',
      displayOrder: 1,
      ageOrder: 10,
      placeholder: true,
      notes: note(
        'Ba của Cường. Tên và số thứ chưa rõ. Xếp trước Chú 7, Chú Khả và Chú Chính vì họ được gọi là Chú (em của ba), không phải Bác. Mốc tuổi chỉ dùng để tính cách gọi, không phải số thứ.',
        "Cuong's father. Name and calling-number unknown. Listed before Chú 7, Chú Khả, and Chú Chính because they are called Chú (a father's younger brothers), not Bác. The age rank is only for older/younger labels, not the public số thứ.",
      ),
    }),
    blank({
      id: 'chu-7',
      familyName: 'Lê',
      gender: 'male',
      birthOrder: 7,
      ageOrder: 50,
      displayOrder: 2,
      placeholder: true,
      notes: note(
        'Em trai của Ba. Tên chưa rõ. Số 7 lấy từ cách gọi Chú 7. Giả định Phú là vợ. Chưa rõ Khả và Chính lớn hay nhỏ hơn.',
        "Ba's younger brother. Name unknown. The number 7 comes from the name Chú 7. Phú is assumed to be his wife. Order relative to Khả and Chính is unknown.",
      ),
    }),
    blank({
      id: 'phu',
      givenName: 'Phú',
      gender: 'female',
      notes: note(
        'Giả định là vợ của Chú 7. Họ chưa rõ.',
        'Assumed wife of Chú 7. Family name unknown.',
      ),
    }),
    blank({
      id: 'chu-kha',
      givenName: 'Khả',
      familyName: 'Lê',
      gender: 'male',
      ageOrder: 50,
      displayOrder: 3,
      notes: note(
        'Em trai của Ba. Số thứ chưa rõ. Giả định Trinh là vợ. Thứ tự so với Chú 7 và Chú Chính chưa được xác nhận.',
        "Ba's younger brother. Calling-number unknown. Trinh is assumed to be his wife. Order relative to Chú 7 and Chú Chính is unconfirmed.",
      ),
    }),
    blank({
      id: 'trinh',
      givenName: 'Trinh',
      gender: 'female',
      notes: note(
        'Giả định là vợ của Chú Khả. Họ chưa rõ. Giữ nguyên chính tả Trinh vì chưa rõ dấu.',
        'Assumed wife of Chú Khả. Family name unknown. Spelled Trinh, without an added tone mark.',
      ),
    }),
    blank({
      id: 'chu-chinh',
      givenName: 'Chính',
      familyName: 'Lê',
      gender: 'male',
      ageOrder: 50,
      displayOrder: 4,
      notes: note(
        'Em trai của Ba. Số thứ chưa rõ. Giả định Nguyệt là vợ.',
        "Ba's younger brother. Calling-number unknown. Nguyệt is assumed to be his wife.",
      ),
    }),
    blank({
      id: 'nguyet',
      givenName: 'Nguyệt',
      gender: 'female',
      notes: note(
        'Giả định là vợ của Chú Chính. Họ chưa rõ.',
        'Assumed wife of Chú Chính. Family name unknown.',
      ),
    }),
    blank({
      id: 'tuan',
      givenName: 'Tuấn',
      familyName: 'Lê',
      gender: 'male',
      displayOrder: 1,
      notes: note(
        'Con của Ba, anh em với Cường. Giả định Hà là vợ. Thứ tự so với Cường chưa rõ — Tuấn đang xếp trước vì được kể trước.',
        "Ba's child and Cuong's sibling. Hà is assumed to be his wife. Who is older is unknown — Tuấn is listed first because he was named first.",
      ),
    }),
    blank({
      id: 'ha',
      givenName: 'Hà',
      gender: 'female',
      notes: note(
        'Giả định là vợ của Tuấn. Họ chưa rõ.',
        'Assumed wife of Tuấn. Family name unknown.',
      ),
    }),
    blank({
      id: 'cuong',
      givenName: 'Cường',
      familyName: 'Lê',
      gender: 'male',
      displayOrder: 2,
      notes: note(
        'Chủ gia phả (Cuong Le). Giả định là một trong 5 người con của Ba. Thứ tự trong anh chị em chưa rõ.',
        "Owner of this register (Cuong Le). Assumed to be one of Ba's five children. Birth order among the siblings is unknown.",
      ),
    }),
  )

  rel('parent', 'ong-02', 'ba')
  rel('parent', 'ong-02', 'chu-7')
  rel('parent', 'ong-02', 'chu-kha')
  rel('parent', 'ong-02', 'chu-chinh')
  rel('spouse', 'chu-7', 'phu')
  rel('spouse', 'chu-kha', 'trinh')
  rel('spouse', 'chu-chinh', 'nguyet')
  rel('parent', 'ba', 'tuan')
  rel('spouse', 'tuan', 'ha')
  rel('parent', 'ba', 'cuong')

  for (let i = 1; i <= 3; i += 1) {
    const id = `child-${i}`
    people.push(
      blank({
        id,
        familyName: 'Lê',
        gender: 'unknown',
        displayOrder: 2 + i,
        placeholder: true,
        notes: note(
          'Một trong 5 người con của Ba. Tên, giới và thứ tự chưa rõ.',
          "One of Ba's five children. Name, gender, and order are unknown.",
        ),
      }),
    )
    rel('parent', 'ba', id)
  }

  people.push(
    blank({
      id: 'an',
      givenName: 'Ân',
      familyName: 'Lê',
      gender: 'male',
      displayOrder: 1,
      notes: note(
        'Con trai của Tuấn và Hà. Thứ tự so với Lê Thái Ân chưa được xác nhận — Ân đang xếp trước.',
        'Son of Tuấn and Hà. Who is older than Lê Thái Ân is unconfirmed — Ân is listed first.',
      ),
    }),
    blank({
      id: 'thai-an',
      givenName: 'Thái Ân',
      familyName: 'Lê',
      gender: 'male',
      displayOrder: 2,
      notes: note('Con trai của Tuấn và Hà.', 'Son of Tuấn and Hà.'),
    }),
  )
  rel('parent', 'tuan', 'an')
  rel('parent', 'ha', 'an')
  rel('parent', 'tuan', 'thai-an')
  rel('parent', 'ha', 'thai-an')

  return { people, relationships, focusPersonId: 'cuong' }
}
