import {ISelectOption} from 'interfaces/form.interface'
import {Badge} from 'modules/acc/helpers'

export const ORDERS_API = 'integration/zavod2/orders/'

export interface IDelivery {
	failed: boolean
	cancel_requested: boolean
	cancel_failed: boolean
	error: string
}

export interface IColorOrder {
	id: number
	customer_name: string
	seller_name: string
	box_model_name: string
	quantity: number
	unit_price: string | null
	zavod2_price: string | null
	kind: 'own' | 'service'
	due_date: string | null
	note: string
	status: string
	zavod2_number: string
	produced_qty: number
	shipped_qty: number
	delivery: IDelivery
	created_at: string
}

export interface IColorBoxModel {
	id: number
	name: string
	size: string
	layers: number
	price: string | null
}

const STATUS: Record<string, [string, string]> = {
	queued: ['Yuborilmoqda', '#64748b'],
	draft: ['Qoralama', '#64748b'],
	pending: ['Tasdiq kutilmoqda', '#b45309'],
	approved: ['Ishga olindi', '#1d4ed8'],
	in_production: ['Ishlab chiqarishda', '#0369a1'],
	ready: ['Tayyor', '#0e7490'],
	closed: ['Yopilgan', '#15803d'],
	cancelled: ['Bekor qilingan', '#b91c1c']
}

export const STATUS_OPTIONS: ISelectOption[] = [
	{value: '', label: 'Status: barchasi'},
	...Object.entries(STATUS).map(([value, [label]]) => ({value, label}))
]

export const KINDS: ISelectOption[] = [
	{value: 'own', label: 'Tsvetnoy sex mahsuloti'},
	{value: 'service', label: 'Xizmat (bizning xomashyo)'}
]

export const isOpen = (order: IColorOrder) => !['closed', 'cancelled'].includes(order.status)

// The order's status, or what went wrong on its way to the color box shop
export const OrderStatus = ({order}: {order: IColorOrder}) => {
	const {failed, cancel_failed, cancel_requested, error} = order.delivery
	const [label, color] = failed ? ['Yuborilmadi', '#b91c1c']
		: cancel_requested ? ['Bekor qilish so‘ralgan', '#b45309']
			: STATUS[order.status] ?? [order.status, '#64748b']
	return (
		<div>
			<Badge label={label} color={color}/>
			{(failed || cancel_failed) && (
				<div style={{color: '#b91c1c', fontSize: '.8rem', marginTop: '.25rem'}}>
					{cancel_failed ? `Bekor qilinmadi: ${error}` : error}
				</div>
			)}
		</div>
	)
}
