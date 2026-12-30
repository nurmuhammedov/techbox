import {useQueryClient} from '@tanstack/react-query'
import {Plus} from 'assets/icons'
import {Button, PageTitle} from 'components'
import {BUTTON_THEME} from 'constants/fields'
import {useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import DataTable from 'modules/acc/components/DataTable'
import {FilterRow, QuerySelect, SearchFilter} from 'modules/acc/components/Filters'
import ReasonModal from 'modules/acc/components/ReasonModal'
import {date, Money, Page, refreshKeys} from 'modules/acc/helpers'
import {useMemo, useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import {showMessage} from 'utilities/alert'
import {decimalToInteger} from 'utilities/common'
import {IColorOrder, isOpen, KINDS, ORDERS_API, OrderStatus, STATUS_OPTIONS} from '../helpers'

type Row = Record<string, any>

const small = {color: '#64748b', fontSize: '.8rem'}

const Table = () => {
	const navigate = useNavigate()
	const queryClient = useQueryClient()
	const {paramsObject: {search, status}, addParams} = useSearchParams()
	const [sending, setSending] = useState<number | null>(null)
	const refresh = () => refreshKeys(queryClient, ORDERS_API)

	const resend = (id: number) => {
		setSending(id)
		interceptor.post(`${ORDERS_API}${id}/resend/`)
			.then(() => {
				showMessage('Buyurtma qayta yuborildi', 'success')
				refresh()
			})
			.catch(() => undefined) // the interceptor has shown the reason
			.finally(() => setSending(null))
	}

	const columns = useMemo<Column<Row>[]>(() => {
		const col = (Header: string, cell: (order: IColorOrder) => unknown) => ({Header, accessor: (r: Row) => cell(r as IColorOrder)}) as Column<Row>
		return [
			col('Raqami', o => <div style={{whiteSpace: 'nowrap'}}>{o.zavod2_number || '-'}<div style={small}>{date(o.created_at)}</div></div>),
			col('Status', o => <OrderStatus order={o}/>),
			col('Mijoz', o => <div>{o.customer_name}<div style={small}>{o.seller_name}</div></div>),
			col('Quti modeli', o => <div>{o.box_model_name || '-'}{o.kind === 'service' && <div style={small}>{KINDS[1].label}</div>}</div>),
			col('Soni', o => decimalToInteger(o.quantity)),
			col('Narxi (dona)', o => <Money v={o.zavod2_price ?? o.unit_price}/>),
			col('Muddati', o => date(o.due_date)),
			col('Tayyor / yuklangan', o => `${decimalToInteger(o.produced_qty) || 0} / ${decimalToInteger(o.shipped_qty) || 0}`),
			col('Amallar', o => isOpen(o) && (
				<div className="flex gap-lg">
					{o.delivery.failed && <Button mini disabled={sending === o.id} onClick={() => resend(o.id)}>Qayta yuborish</Button>}
					{!o.delivery.cancel_requested &&
						<Button mini theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => addParams({modal: 'cancel-color-order', target: o.id})}>Bekor qilish</Button>}
				</div>
			))
		]
	}, [sending, search, status])

	return (
		<Page>
			<PageTitle title="Buyurtmalar">
				<Button icon={<Plus/>} onClick={() => navigate('add')}>Buyurtma yuborish</Button>
			</PageTitle>
			<DataTable endpoint={ORDERS_API} params={{search, status}} columns={columns} numbered={false}
			           filters={<FilterRow>
				           <SearchFilter placeholder="Raqam, mijoz yoki model bo‘yicha qidirish"/>
				           <QuerySelect query="status" options={STATUS_OPTIONS}/>
			           </FilterRow>}/>
			<ReasonModal id="cancel-color-order" title="Buyurtmani bekor qilish" label="Bekor qilish sababi" button="Buyurtmani bekor qilish"
			             url={(id) => `${ORDERS_API}${id}/cancel/`} onDone={refresh}/>
		</Page>
	)
}

export default Table
