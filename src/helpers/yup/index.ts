import {IFIle} from 'interfaces/form.interface'
import * as yup from 'yup'

// Login validation
const usernameSchema = yup
    .string()
    .trim()
    .required('This field is required')
    .min(5, 'Login must be at least 5 characters long')
    .max(30, 'Login must not exceed 30 characters')
    .matches(/^\S*$/, 'You cannot leave a space in the login')
    .matches(/^[a-zA-Z0-9_]+$/, 'The login can only contain letters, numbers, and underscores')
    .matches(/^(?!\d)[a-zA-Z0-9_]+$/, 'Login cannot start with a number')
    .matches(/^(?!_)[a-zA-Z0-9_]+(?<!_)$/, 'Login cannot begin or end with an underscore')
    .matches(/^(?!.*_{2})/, 'It is not possible to type consecutive underscores in a login')

// Password validation
const passwordSchema = yup
    .string()
    .trim()
    .required('This field is required')
    .min(8, 'Password must be at least 8 characters long')
    .max(30, 'Password must not exceed 30 characters')
    .matches(/^\S*$/, 'You cannot leave a space in the password')
    .matches(/^[a-zA-Z0-9!@#$%^&*()_]+$/, 'Password can only contain letters, numbers, underscores, and special characters (!@#$%^&*)')

const dateField = yup
    .string()
    .length(10, 'The entered date is not valid')
    .transform((value) => {
        if (!value) return value
        const [day, month, year] = value.split('.')
        return `${year}-${month}-${day}`
    })
    .test('isValidDate', 'The entered date is not valid', (value) => {
        if (!value) return false
        const [year, month, day] = value.split('-').map(Number)
        const date = new Date(year, month - 1, day)
        return (
            date.getFullYear() === year &&
            date.getMonth() === month - 1 &&
            date.getDate() === day
        )
    })

// Confirm password validation
const confirmPasswordSchema = yup
    .string()
    .trim()
    .oneOf([yup.ref('password'), undefined], 'Passwords did not match')
    .required('This field is required')

// AUTHENTICATION
const loginSchema = yup.object().shape({
    username: usernameSchema,
    password: passwordSchema
})

// ROLES && POSITIONS
const rolesSchema = yup.object().shape({
    name: yup.string().trim().required('This field is required'),
    categories: yup.array().required('This field is required'),
    comment: yup.string().transform(v => v ? v : '').nullable().optional()
})

const positionsSchema = yup.object().shape({
    name: yup.string().trim().required('This field is required'),
    experience: yup.string().trim().required('This field is required')
})


// EMPLOYEES
// const employeeSchema = yup.object().shape({
// 	lastname: yup.string().trim().required('This field is required'),
// 	firstname: yup.string().trim().required('This field is required'),
// 	middle_name: yup.string().trim().required('This field is required'),
// 	pinfl: yup.string().trim().required('This field is required').length(14, 'The entered date is not valid'),
// 	card_number: yup
// 		.string()
// 		.trim()
// 		.required('This field is required')
// 		.length(16, 'The entered date is not valid')
// 		.transform((value) => {
// 			if (typeof value === 'string') {
// 				return value.split(' ').join('')
// 			}
// 			return value
// 		}),
// 	passport: yup
// 		.string()
// 		.trim()
// 		.required('This field is required')
// 		.length(10, 'The entered date is not valid')
// 		.transform((value) => {
// 			if (typeof value === 'string') {
// 				return value.toUpperCase()
// 			}
// 			return value
// 		}),
// 	address: yup.string().trim().required('This field is required'),
// 	phone: yup.string().trim().required('This field is required').length(17, 'The entered date is not valid'),
// 	position: yup.number().required('This field is required'),
// 	birthday: dateField.required('This field is required').test('isNotFutureDate', 'How are you going to include someone who is not born?', (value) => {
// 		if (!value) return false
// 		const [year, month, day] = value.split('-').map(Number)
// 		const inputDate = new Date(year, month - 1, day)
// 		const today = new Date()
// 		today.setHours(0, 0, 0, 0)
// 		return inputDate <= today
// 	})
// })

const employeeSchema = yup.object().shape({
    lastname: yup.string().trim().required('This field is required'),
    firstname: yup.string().trim().required('This field is required'),
    middle_name: yup.string().trim().required('This field is required'),

    pinfl: yup
        .string()
        .trim()
        .length(14, 'The entered date is not valid')
        .nullable()
        .transform((value) => (value === '' ? null : value)),

    card_number: yup
        .string()
        .trim()
        .length(16, 'The entered date is not valid')
        .nullable()
        .transform((value) => {
            if (typeof value === 'string') {
                const cleaned = value.split(' ').join('')
                return cleaned === '' ? null : cleaned
            }
            return value
        }),

    passport: yup
        .string()
        .trim()
        .length(10, 'The entered date is not valid')
        .nullable()
        .transform((value) => {
            if (typeof value === 'string') {
                const cleaned = value.toUpperCase()
                return cleaned === '' ? null : cleaned
            }
            return value
        }),

    address: yup.string().trim().nullable().transform((value) => (value === '' ? null : value)),

    phone: yup
        .string()
        .trim()
        .length(17, 'The entered date is not valid')
        .nullable()
        .transform((value) => (value === '' ? null : value)),

    position: yup.number().nullable(),

    birthday: yup
        .string()
        .transform((value) => {
            if (!value || value.trim() === '') return null
            const [day, month, year] = value.split('.')
            return `${year}-${month}-${day}`
        })
        .nullable()
        .test('isValidDate', 'The entered date is not valid', (value) => {
            if (!value) return true // null yoki undefined bo‘lsa — xato emas
            const [year, month, day] = value.split('-').map(Number)
            const date = new Date(year, month - 1, day)
            return (
                date.getFullYear() === year &&
                date.getMonth() === month - 1 &&
                date.getDate() === day
            )
        })
        .nullable()
        .transform((value) => (value === '' ? null : value))
        .test(
            'isNotFutureDate',
            'How are you going to include someone who is not born?',
            (value) => {
                if (!value) return true // allow null
                const [year, month, day] = value.split('-').map(Number)
                const inputDate = new Date(year, month - 1, day)
                const today = new Date()
                today.setHours(0, 0, 0, 0)
                return inputDate <= today
            }
        )
})


const userSchema = yup.object().shape({
    employee: yup.number().required('This field is required'),
    role: yup.number().required('This field is required'),
    username: usernameSchema,
    password: passwordSchema,
    password_confirm: confirmPasswordSchema
})

const unitsSchema = yup.object().shape({
    name: yup.string().trim().required('This field is required'),
    symbol: yup.string().trim().optional().nullable().transform(v => v ? v : null)
})

const communalsSchema = yup.object().shape({
    name: yup.string().required('This field is required'),
    unit_of: yup.number().required('This field is required'),
    type: yup.string().required('This field is required'),
    currency: yup.string().required('This field is required')
})

// Elektr resursida tarif vaqt oralig'i bilan, qolganlarida hajm oralig'i bilan beriladi.
// `is_time_based` — faqat forma ichidagi yordamchi bayroq, backendga yuborilmaydi.
const tariffsSchema = yup.object().shape({
    resource: yup.number().required('This field is required'),
    price: yup.string().required('This field is required'),
    currency: yup.string().required('This field is required'),
    is_time_based: yup.boolean().optional(),
    from_value: yup
        .number()
        .nullable()
        .transform((value, original) => original === '' || original === null ? null : value)
        .when('is_time_based', {
            is: true,
            then: (schema) => schema.optional().nullable(),
            otherwise: (schema) => schema.required('This field is required')
        }),
    to_value: yup
        .number()
        .nullable()
        .transform((value, original) => original === '' || original === null ? null : value)
        .optional(),
    from_time: yup
        .string()
        .nullable()
        .transform(v => v ? v : null)
        .when('is_time_based', {
            is: true,
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.optional().nullable()
        }),
    to_time: yup
        .string()
        .nullable()
        .transform(v => v ? v : null)
        .when('is_time_based', {
            is: true,
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.optional().nullable()
        }),
    time_range: yup.string().trim().optional().nullable().transform(v => v ? v : null)
})

// Hisobot maydonlari resurs turiga bog'liq:
//   meter    → meter_value majburiy, summa avtomatik
//   electric → meter_value + total_price (summa qo'lda)
//   fixed    → consumption majburiy
// `resource_type` — forma ichidagi yordamchi maydon, backendga yuborilmaydi.
const reportsSchema = yup.object().shape({
    resource: yup.number().required('This field is required'),
    resource_type: yup.string().optional(),
    year: yup.number().required('This field is required'),
    month: yup.number().required('This field is required'),
    amount_paid: yup.string().required('This field is required'),
    meter_value: yup
        .string()
        .nullable()
        .transform(v => v ? v : null)
        .when('resource_type', {
            is: (value: string) => value === 'meter' || value === 'electric',
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.optional().nullable()
        }),
    total_price: yup
        .string()
        .nullable()
        .transform(v => v ? v : null)
        .when('resource_type', {
            is: 'electric',
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.optional().nullable()
        }),
    consumption: yup
        .string()
        .nullable()
        .transform(v => v ? v : null)
        .when('resource_type', {
            is: 'fixed',
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.optional().nullable()
        })
})

const userUpdateSchema = yup.object().shape({
    role: yup.number().required('This field is required'),
    username: usernameSchema
})

// MATERIALS
const materialSchema = yup.object().shape({
    name: yup
        .string()
        .trim()
        .required('This field is required'),
    name_seller: yup
        .string()
        .trim()
        .required('This field is required'),
    weight_1x1: yup
        .string()
        .trim()
        .required('This field is required')
})

const sellerMaterialSchema = yup.object().shape({
    name: yup
        .string()
        .trim()
        .required('This field is required')
})

export const countrySchema = yup.object().shape({
    name: yup
        .string()
        .trim()
        .required('This field is required')
})

export const supplierSchema = yup.object().shape({
    name: yup
        .string()
        .trim()
        .required('This field is required'),
    opening_debt: yup
        .number()
        .transform((_, originalValue) => (originalValue === '' || originalValue === null || originalValue === undefined ? null : Number(originalValue)))
        .nullable()
        .min(0, 'Must be 0 or greater')
})

const formatSchema = yup.object().shape({
    format: yup
        .string()
        .trim()
        .required('This field is required')
})

// WAREHOUSE
const warehouseSchema = yup.object().shape({
    name: yup
        .string()
        .trim()
        .required('This field is required'),
    address: yup
        .string()
        .trim()
        .required('This field is required'),
    area: yup
        .string()
        .trim()
        .required('This field is required')
})

const semiFinishedWarehouseSchema = yup.object().shape({
    name: yup
        .string()
        .trim()
        .required('This field is required'),
    area: yup
        .string()
        .trim()
        .required('This field is required')
})

const warehouseOrdersSchema = yup.object().shape({
    material: yup
        .number()
        .transform(value => value ? Number(value) : null)
        .required('This field is required'),
    warehouse: yup
        .number()
        .transform(value => value ? Number(value) : null)
        .required('This field is required'),
    weight: yup
        .array()
        .default([{
            made_in: null,
            name: '',
            price: '',
            supplier: null,
            weight: undefined
        }])
        .of(
            yup.object({
                made_in: yup.number().optional().nullable().transform(value => value ? value : null),
                supplier: yup.number().optional().nullable().transform(value => value ? value : null),
                name: yup.string().trim().required('This field is required'),
                price: yup
                    .string()
                    .trim()
                    .required('This field is required'),
                weight: yup.string().trim().required('This field is required')
            })
        ).required('This field is required'),
    format: yup
        .number()
        .required('This field is required')
})


// PRODUCTS
const productSchema = yup.object().shape({
    customer: yup
        .number()
        .required('This field is required'),
    name: yup
        .string()
        .trim()
        .required('This field is required')
        .max(100, 'Must not exceed 100 characters'),
    is_list: yup.boolean().nullable(),
    width: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        }).transform(v => v ? v : null),
    height: yup
        .string()
        .trim()
        .nullable()
        .transform(v => v ? v : null),
    length: yup
        .string()
        .trim()
        .required('This field is required'),
    box_ear: yup
        .string()
        .trim()
        .nullable()
        .transform(v => v ? v : null),
    format: yup
        .number()
        .required('This field is required'),
    logo: yup
        .object<IFIle>()
        .shape({
            name: yup.string().nullable(),
            id: yup.number().nullable(),
            file: yup.string().nullable()
        })
        .nullable()
        .notRequired(),
    layer: yup
        .array()
        .of(yup.string().trim().required('This field is required'))
        .nullable()
        .transform(value => value?.length > 0 ? value : null)
})

// ORDERS
const ordersSchema = yup.object().shape({
    product: yup
        .number()
        .nullable()
        .transform(value => value ? value : null),
    count: yup
        .string()
        .trim()
        .required('This field is required'),
    comment: yup
        .string()
        .trim()
        .transform(v => v ? v : '')
        .optional()
        .nullable(),
    price: yup
        .string()
        .trim()
        .required('This field is required'),
    money_paid: yup
        .string()
        .trim()
        .transform(v => v ? v : '0')
        .optional()
        .nullable(),
    is_list: yup.boolean().nullable(),
    name: yup
        .string()
        .trim()
        .required('This field is required')
        .max(100, 'Must not exceed 100 characters'),
    width: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        }).transform(v => v ? v : null),
    height: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        }).transform(v => v ? v : null),
    length: yup
        .string()
        .trim()
        .required('This field is required').transform(v => v ? v : null),
    box_ear: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        }).transform(v => v ? v : null),
    format: yup
        .number()
        .required('This field is required'),
    logo: yup
        .object<IFIle>()
        .shape({
            name: yup.string().nullable(),
            id: yup.number().nullable(),
            file: yup.string().nullable()
        })
        .nullable()
        .notRequired(),
    layer: yup
        .array()
        .of(yup.string().trim().required('This field is required'))
        .nullable()
        .transform(value => value?.length > 0 ? value : null),
    deadline: dateField.required('This field is required')
})

const ordersSchema2 = yup.object().shape({
    product: yup
        .number()
        .nullable(),
    count: yup
        .string()
        .trim()
        .required('This field is required'),
    comment: yup
        .string()
        .trim()
        .transform(v => v ? v : '')
        .optional()
        .nullable(),
    price: yup
        .string()
        .trim()
        .required('This field is required'),
    money_paid: yup
        .string()
        .trim()
        .transform(v => v ? v : '0')
        .optional()
        .nullable(),
    name: yup
        .string()
        .trim()
        .required('This field is required')
        .max(100, 'Must not exceed 100 characters'),
    width: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        }).transform(v => v ? v : null),
    height: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        })
        .transform(v => v ? v : null),
    length: yup
        .string()
        .trim()
        .required('This field is required'),
    box_ear: yup
        .string()
        .trim()
        .when('is_list', {
            is: true,
            then: (schema) => schema.nullable(),
            otherwise: (schema) => schema.required('This field is required')
        })
        .transform(v => v ? v : null),
    format: yup
        .number()
        .required('This field is required'),
    logo: yup
        .object<IFIle>()
        .shape({
            name: yup.string().nullable(),
            id: yup.number().nullable(),
            file: yup.string().nullable()
        })
        .nullable()
        .notRequired(),
    layer: yup
        .array()
        .of(yup.string().trim().required('This field is required'))
        .nullable()
        .transform(value => value?.length > 0 ? value : null),
    is_list: yup.boolean().nullable(),
    deadline: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .test('isValidDate', 'The entered date is not valid', (value) => {
            if (!value) return true

            if (value.length !== 10) return false

            const [year, month, day] = value.split('-').map(Number)
            const date = new Date(year, month - 1, day)
            return (
                date.getFullYear() === year &&
                date.getMonth() === month - 1 &&
                date.getDate() === day
            )
        })
        .transform((value) => {
            if (!value) return null
            const [day, month, year] = value.split('.')
            return `${year}-${month}-${day}`
        })
})

const groupOrdersSchema = yup.object().shape({
    has_addition: yup.boolean().nullable(),
    gofra: yup.boolean().nullable(),
    glue_square: yup.string().required('This field is required'),
    ymo1: yup.boolean().nullable(),
    fleksa: yup.boolean().nullable(),
    ymo2: yup.boolean().nullable(),
    tikish: yup.boolean().nullable(),
    yelimlash: yup.boolean().nullable(),
    is_last: yup.boolean().nullable(),
    x: yup
        .string()
        .trim()
        .transform(value => value ? value : null)
        .when('has_addition', {
            is: true,
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.nullable()
        }),
    y: yup
        .string()
        .trim()
        .transform(value => value ? value : null)
        .when('has_addition', {
            is: true,
            then: (schema) => schema.required('This field is required'),
            otherwise: (schema) => schema.nullable()
        }),
    deadline: yup
        .string()
        .when('has_addition', {
            is: true,
            then: (schema) => schema
                .nullable()
                .optional(),
            otherwise: (schema) => schema
                .nullable()
                .optional()
        }),
    count: yup
        .string()
        .trim()
        .nullable()
        .when('has_addition', {
            is: true,
            then: (schema) => schema.nullable().optional(),
            otherwise: (schema) => schema
                .transform(value => value ? value : '0')
                .nullable()
        }),
    separated_raw_materials_format: yup
        .number()
        .required('This field is required')
})

const temporaryOrderSchema = yup.object().shape({
    gofra: yup.boolean().nullable(),
    ymo1: yup.boolean().nullable(),
    fleksa: yup.boolean().nullable(),
    ymo2: yup.boolean().nullable(),
    tikish: yup.boolean().nullable(),
    yelimlash: yup.boolean().nullable(),
    is_last: yup.boolean().nullable(),
    is_vertical: yup.boolean().nullable(),
    l0: yup
        .string()
        .trim()
        .required('This field is required'),
    l1: yup
        .string()
        .trim()
        .required('This field is required'),
    l2: yup
        .string()
        .trim()
        .required('This field is required'),
    l3: yup
        .string()
        .trim()
        .required('This field is required'),
    l4: yup
        .string()
        .trim()
        .required('This field is required'),
    l5: yup
        .string()
        .trim()
        .required('This field is required'),
    layer: yup
        .array()
        .of(yup.string().trim().required('This field is required'))
        .nullable(),
    deadline: dateField.required('This field is required'),
    count_entered_leader: yup
        .string()
        .trim()
        .required('This field is required'),
    length: yup
        .string()
        .trim()
        .required('This field is required'),
    piece: yup
        .string()
        .trim()
        .required('This field is required')
})

const temporaryOrderSchema2 = yup.object().shape({
    gofra: yup.boolean().nullable(),
    ymo1: yup.boolean().nullable(),
    fleksa: yup.boolean().nullable(),
    ymo2: yup.boolean().nullable(),
    tikish: yup.boolean().nullable(),
    yelimlash: yup.boolean().nullable(),
    is_last: yup.boolean().nullable(),
    is_vertical: yup.boolean().nullable(),
    l0: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(v => v ? v : null),
    l1: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(v => v ? v : null),
    l2: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(v => v ? v : null),
    l3: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(v => v ? v : null),
    l4: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(v => v ? v : null),
    l5: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(v => v ? v : null),
    layer: yup
        .array()
        .of(yup.string().trim().required('This field is required'))
        .nullable(),
    deadline: dateField.required('This field is required'),
    count_entered_leader: yup
        .string()
        .trim()
        .required('This field is required'),
    length: yup
        .string()
        .trim()
        .required('This field is required'),
    piece: yup
        .string()
        .trim()
        .required('This field is required')
})

// Buyurtmani tahrirlash modalida `length` maydoni yo'q — u faqat guruh buyurtmani
// tahrirlashda (operator-orders/edit-group) qoladi
const temporaryOrderSchemaWithoutLength = temporaryOrderSchema.omit(['length'])
const temporaryOrderSchema2WithoutLength = temporaryOrderSchema2.omit(['length'])

const YMOOrderSchema = yup.object().shape({
    gofra: yup.boolean().nullable(),
    ymo1: yup.boolean().nullable(),
    fleksa: yup.boolean().nullable(),
    ymo2: yup.boolean().nullable(),
    tikish: yup.boolean().nullable(),
    yelimlash: yup.boolean().nullable(),
    is_last: yup.boolean().nullable(),
    is_vertical: yup.boolean().nullable()
})

const operatorOrderSchema = yup.object().shape({
    warehouse: yup
        .number()
        .transform(value => value ? Number(value) : null)
        .required('This field is required'),
    glue: yup
        .number()
        .transform(value => value ? Number(value) : null)
        .required('This field is required'),
    comment: yup.string().trim().nullable().optional().transform(v => v === '' ? null : v),
    glue_amount: yup.string().trim().required('This field is required'),
    data: yup
        .array()
        .of(yup.object().shape({
            material: yup.array().required('This field is required'),
            layer: yup.number().required('This field is required'),
            weight: yup.string().trim().required('This field is required')
        }))
        .required('This field is required')
})

const operatorsOrderSchema = yup.object().shape({
    percentage: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(value => value ? value : null),
    weight: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(value => value ? value : null),
    warehouse: yup
        .number()
        .optional()
        .nullable()
        .transform(value => value ? Number(value) : null),
    pallet: yup.string().trim().optional().nullable().transform(value => value ? value : '0'),
    area: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(value => value ? value : null),
    data: yup
        .array()
        .of(yup.object().shape({
            order: yup.number().required('This field is required'),
            // warehouse: yup.number().required('This field is required'),
            count: yup.string().trim().required('This field is required')
        }))
        .required('This field is required')
})

const flexOperatorsOrderSchema = yup.object().shape({
    percentage: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(value => value ? value : null),
    weight: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(value => value ? value : null),
    warehouse: yup
        .number()
        .optional()
        .nullable()
        .transform(value => value ? Number(value) : null),
    area: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform(value => value ? value : null),
    count: yup.string().trim().required('This field is required')
})

// CLIENTS
const clientsSchema = yup.object().shape({
    company_name: yup.string().trim().required('This field is required'),
    fullname: yup.string().trim().required('This field is required'),
    partnership_year: yup.string().trim().nullable(),
    stir: yup.string().trim().nullable().transform(value => value ? value : null).length(9, 'The entered date is not valid'),
    phone: yup.string().trim().required('This field is required').length(17, 'The entered date is not valid'),
    opening_debt: yup
        .number()
        .transform((_, originalValue) => (originalValue === '' || originalValue === null || originalValue === undefined ? null : Number(originalValue)))
        .nullable()
        .min(0, 'Must be 0 or greater')
})


export const clientsSchema2 = yup.object().shape({
    customer: yup
        .number()
        .required('This field is required'),
    company_name: yup.string().trim().optional().nullable(),
    fullname: yup.string().trim().nullable().optional(),
    partnership_year: yup.string().trim().nullable().optional(),
    stir: yup.string().trim().nullable().optional(),
    phone: yup.string().trim().optional().nullable()
})

export const orderUpdateSchema = yup.object().shape({
    count_after_processing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    invalid_material_in_processing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    percentage_after_processing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    mkv_after_processing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),

    // Flex (fleksa) related fields
    count_after_flex: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    invalid_material_in_flex: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    percentage_after_flex: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    mkv_after_flex: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),

    // Sewing (tikish) related fields
    count_after_bet: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    invalid_material_in_bet: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    percentage_after_bet: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    mkv_after_bet: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),

    // Gluing (yelishlash) related fields
    count_after_gluing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    invalid_material_in_gluing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    percentage_after_gluing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null)),
    mkv_after_gluing: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => (value ? value : null))

})


const soldSchema = yup.object().shape({
    count: yup
        .string()
        .trim()
        .required('This field is required')
        .test('positive', 'Kamida 1 dona soting', (v) => Number(String(v ?? '').replace(/\s/g, '')) >= 1),
    price: yup
        .string()
        .trim()
        .required('This field is required'),
    money_paid: yup
        .string()
        .trim()
        .transform(v => v ? v : '0')
        .optional()
        .nullable(),
    customer: yup
        .number()
        .required('This field is required')
})

const schema = yup.object().shape({
    count: yup
        .string()
        .trim()
        .required('This field is required')
})

export const defectiveSchema = yup.object().shape({
    count: yup
        .string()
        .trim()
        .optional()
        .nullable()
        .transform((value) => value ? value : null),
    weight: yup
        .string()
        .trim()
        .required('This field is required')
})

export const soldDefectiveSchema = yup.object().shape({
    price: yup
        .string()
        .trim()
        .required('This field is required'),
    weight: yup
        .string()
        .trim()
        .required('This field is required')
})


const splitSchema = yup.object().shape({
    count: yup
        .string()
        .trim()
        .required('This field is required'),
    logo: yup
        .object<IFIle>()
        .shape({
            name: yup.string().nullable(),
            id: yup.number().nullable(),
            file: yup.string().nullable()
        })
        .required('This field is required'),
    out_of: yup
        .string()
        .trim()
        .nullable()
        .optional()
        .transform(v => v === '' ? null : v),
    comment: yup
        .string()
        .trim()
        .transform(v => v ? v : '')
        .optional()
        .nullable()
})


const countSchema = yup.object().shape({
    data: yup
        .array()
        .default([])
        .of(yup.object().shape({
            id: yup.string().trim().required('This field is required'),
            weight: yup.string().trim().transform(value => value ? value : '0')
        }))
        .required('This field is required')
})

// HR SCHEMAS
const laborProtectionSchema = yup.object().shape({
    employee: yup.string().required('This field is required'),
    certificate_number: yup.string().trim().required('This field is required'),
    end_date: yup.string().required('This field is required'),
    validity_period: yup.string().required('This field is required'),
    is_daily: yup.string().optional(),
    file: yup.mixed().optional().nullable()
})

const eventSchema = yup.object().shape({
    name: yup.string().trim().required('This field is required')
})

const accidentSchema = yup.object().shape({
    employee: yup.string().required('This field is required'),
    event: yup.string().required('This field is required'),
    date: yup.string().required('This field is required'),
    description: yup.string().trim().required('This field is required')
})

const participationSchema = yup.object().shape({
    employee: yup.string().required('This field is required'),
    date: yup.string().required('This field is required'),
    arrival_time: yup
        .string()
        .required('This field is required')
        .matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'The entered date is not valid'),
    time_leave: yup
        .string()
        .nullable()
        .optional()
        .transform((v) => (v === '' ? null : v))
        .test('isValidTime', 'The entered date is not valid', (value) => !value || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)),
    came_late: yup.string().optional(),
    came_late_reason: yup.string().trim().optional().nullable().transform(v => v === '' ? null : v)
})


export {
    semiFinishedWarehouseSchema,
    flexOperatorsOrderSchema,
    confirmPasswordSchema,
    sellerMaterialSchema,
    warehouseOrdersSchema,
    operatorsOrderSchema,
    temporaryOrderSchema,
    operatorOrderSchema,
    temporaryOrderSchema2,
    temporaryOrderSchemaWithoutLength,
    temporaryOrderSchema2WithoutLength,
    groupOrdersSchema,
    splitSchema,
    userUpdateSchema,
    positionsSchema,
    warehouseSchema,
    YMOOrderSchema,
    countSchema,
    employeeSchema,
    soldSchema,
    ordersSchema2,
    materialSchema,
    schema,
    productSchema,
    clientsSchema,
    communalsSchema,
    unitsSchema,
    tariffsSchema,
    reportsSchema,
    formatSchema,
    ordersSchema,
    loginSchema,
    rolesSchema,
    userSchema,
    laborProtectionSchema,
    eventSchema,
    accidentSchema,
    participationSchema
}