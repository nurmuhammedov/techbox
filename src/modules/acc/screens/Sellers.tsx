import {Card, DetailButton, ReactTable} from 'components'
import {useData, useSearchParams} from 'hooks'
import {useMemo} from 'react'
import {useNavigate} from 'react-router-dom'
import {Column} from 'react-table'
import {FilterRow, SearchFilter} from '../components/Filters'
import RangeChips, {useRange} from '../components/RangeChips'
import {API, Badge, cur, money, Money, Note, Page, StatCard, Stats} from '../helpers'

type Row = Record<string, any> & {id: string | number}
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{v as string}</span>
export const Grade = ({eff, grade}: {eff: number, grade: string}) =>
	<Badge label={`${eff}% · ${grade === 'good' ? 'yaxshi' : 'past'}`} color={grade === 'good' ? '#15803d' : '#b45309'}/>

const Sellers = () => {
	const navigate = useNavigate()
	const range = useRange()
	const {paramsObject: {search}} = useSearchParams()
	const {data, isPending} = useData<Row>(`${API}/sellers`, true, {start_date: range.start_date, end_date: range.end_date, search})
	const t = data?.totals ?? {}
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sotuvchi', accessor: (r: Row) => <div><div>{r.name}</div><div style={{color: '#64748b', fontSize: '.8rem'}}>{r.phone || ''}</div></div>},
		{Header: 'Mijoz', accessor: (r: Row) => r.customers},
		{Header: 'Faol', accessor: (r: Row) => r.active_orders},
		{Header: 'Sotuv', accessor: (r: Row) => <Money v={r.sales}/>},
		{Header: 'Tushum', accessor: (r: Row) => <Money v={r.paid}/>},
		{Header: 'Qarzdorlik', accessor: (r: Row) => <Money v={r.debt}/>},
		{Header: 'Samaradorlik', accessor: (r: Row) => <Grade eff={r.efficiency} grade={r.grade}/>},
		{Header: 'Bonus / jarima', accessor: (r: Row) => <span style={{whiteSpace: 'nowrap'}}>{money(r.bonus)} / {money(r.penalties)}</span>},
		{Header: 'Amallar', accessor: (r: Row) => <DetailButton onClick={() => navigate(`${r.id}?range=${range.range}`)}/>}
	], [navigate, range.range])
	return (
		<Page>
			<RangeChips/>
			<Stats>
				<StatCard label="Jami sotuv summasi" value={big(cur(t.sales ?? 0))}/>
				<StatCard label="Real tushum" value={big(cur(t.paid ?? 0))}/>
				<StatCard label="Sotuv qarzdorligi" value={big(cur(t.debt ?? 0))}/>
				<StatCard label="O‘rtacha samaradorlik" value={big(`${t.efficiency ?? 0}%`)} hint="reja / fakt" hintColor="#64748b"/>
			</Stats>
			<Card>
				<FilterRow><SearchFilter placeholder="Sotuvchi"/></FilterRow>
				<ReactTable columns={columns} data={(data?.results ?? []) as Row[]} isLoading={isPending}/>
			</Card>
			<Note style={{marginTop: '1rem'}}>Sotuv summasi — rasmiylashtirilgan sotuv hujjatlari. Real tushum — mijozlardan haqiqatda kelib tushgan pul. Ikkalasi bir xil ko‘rsatkich sifatida ishlatilmaydi.</Note>
		</Page>
	)
}

export default Sellers
