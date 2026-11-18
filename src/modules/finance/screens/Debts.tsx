import {PageTitle} from 'components'
import {useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {Link} from 'react-router-dom'
import {Column} from 'react-table'
import DataTable from '../components/DataTable'
import {FilterBar, QuerySelect, SearchFilter} from '../components/Filters'
import {amounts, AmountsCell, date, DEBT_STATUSES, Note, PAGE_BODY, PageHead, STAT_GRID, StatCard} from '../helpers'

type Row = Record<string, any>

const Debts = () => {
	const {paramsObject: {search, status}} = useSearchParams()
	const {data: summary} = useData<Row>('accounting/debts/summary')
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Mijoz', accessor: (r: Row) => <b>{r.company_name}</b>},
		{Header: 'Telefon', accessor: (r: Row) => r.phone || '-'},
		{Header: 'Sotilgan tovarlar', accessor: (r: Row) => <AmountsCell v={r.sales}/>},
		{Header: 'To‘langan', accessor: (r: Row) => <AmountsCell v={r.paid}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <AmountsCell v={r.debt}/>},
		{Header: 'Oxirgi to‘lov', accessor: (r: Row) => date(r.last_payment_date)},
		{Header: 'Amal', accessor: (r: Row) => <Link to={`/accounting/debts/${r.id}`}>Batafsil</Link>}
	], [])
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto'}}>
			<PageTitle title="Mijozlar qarzdorligi"/>
			<PageHead title="Mijozlar qarzdorligi" subtitle="Sotuv va tushumlar asosida mijozlarning umumiy qarzdorligi."/>
			<FilterBar>
				<SearchFilter placeholder="Mijoz yoki STIR bo‘yicha qidirish"/>
				<QuerySelect query="status" options={DEBT_STATUSES}/>
			</FilterBar>
			<div style={{...STAT_GRID, marginBottom: '1rem'}}>
				<StatCard label="Jami sotuv" value={amounts(summary?.sales)}/>
				<StatCard label="Jami to‘langan" value={amounts(summary?.paid)}/>
				<StatCard label="Umumiy qarzdorlik" value={amounts(summary?.debt)}
				          hint={summary ? `${summary.debtors_count} ta qarzdor mijoz` : undefined} hintColor="#64748b"/>
			</div>
			<DataTable endpoint="accounting/debts" params={{search, status}} columns={columns} title="Mijozlar bilan hisob-kitob"/>
			<div style={{marginTop: '1rem'}}>
				<Note>Qarzdorlik = sotilgan tovarlar summasi − mijozdan kelgan pul. Sotuv summasi sotilgan paytdagi narx bilan hisoblanadi, keyin narx o‘zgarsa ham eski qarz o‘zgarmaydi. So‘m va dollar alohida yuritiladi.</Note>
			</div>
		</div>
	)
}

export default Debts
