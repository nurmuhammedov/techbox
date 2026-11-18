import {Button, Card, PageTitle, ReactTable} from 'components'
import {useData} from 'hooks'
import {useMemo} from 'react'
import {useParams} from 'react-router-dom'
import {Column} from 'react-table'
import {amounts, CARD, cur, date, Fact, labelOf, Note, PAGE_BODY, PageHead, PAYMENT_METHODS} from '../helpers'

type Row = Record<string, any> & {id: string | number}

const LeaderCustomerDetail = () => {
	const {id} = useParams()
	const {data} = useData<Row>(`accounting/leader/customers/${id}`, !!id)
	const incomeCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => <b>{date(r.date)}</b>},
		{Header: 'Tushum', accessor: (r: Row) => cur(r.amount, r.currency)},
		{Header: 'To‘lov usuli', accessor: (r: Row) => labelOf(PAYMENT_METHODS, r.payment_method)},
		{Header: 'Foiz', accessor: (r: Row) => `${Number(r.rate)}%`},
		{Header: 'Hisoblangan ulush', accessor: (r: Row) => cur(r.fee_amount, r.currency)},
		{Header: 'Qarzdan yopildi', accessor: (r: Row) => cur(r.effective_amount, r.currency)}
	], [])
	const rateCols = useMemo<Column<Row>[]>(() => [
		{Header: 'Amal qilish sanasi', accessor: (r: Row) => <b>{date(r.effective_from)}</b>},
		{Header: 'Foiz', accessor: (r: Row) => `${Number(r.rate)}%`},
		{Header: 'Sabab', accessor: (r: Row) => r.reason || '-'},
		{Header: 'Kim o‘zgartirgan', accessor: (r: Row) => r.created_by_name || '-'},
		{Header: 'Kiritilgan', accessor: (r: Row) => date(r.created_at)}
	], [])
	if (!data) return null
	const title = `${data.company_name} — mijoz ma’lumotlari`
	return (
		<div className="flex flex-col flex-1" style={{...PAGE_BODY, overflowY: 'auto', gap: '1rem'}}>
			<PageTitle title={title}>
				<Button navigate={`/leader-customers/${id}/rate`}>Foizni o‘zgartirish</Button>
			</PageTitle>
			<PageHead title={title} subtitle="Kompaniya va kelishilgan foiz bo‘yicha batafsil ma’lumot."/>
			<div style={{...CARD, padding: '1.25rem 1.5rem', display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))'}}>
				<Fact label="Kompaniya / STIR" value={[data.company_name, data.stir].filter(Boolean).join(' · ')}/>
				<Fact label="Mas’ul shaxs" value={data.responsible_person || '-'}/>
				<Fact label="Kelishuv sanasi" value={date(data.agreement_date)}/>
				<Fact label="Amaldagi foiz" value={data.rate === null ? 'belgilanmagan' : `${Number(data.rate)}%`}/>
				<Fact label="Qarzdorlik" value={amounts(data.debt)}/>
			</div>
			<Card>
				<div style={{padding: '1rem 1.25rem 0', fontWeight: 600}}>Tushum va hisoblangan ulush</div>
				<ReactTable columns={incomeCols} data={(data.incomes ?? []) as Row[]}/>
			</Card>
			<Note>Hisoblangan jami ulush: {amounts(data.fee)}. Ulush mijozning qarzidan alohida ko‘rsatiladi.</Note>
			<Card>
				<div style={{padding: '1rem 1.25rem 0', fontWeight: 600}}>Foiz o‘zgarishlari tarixi</div>
				<ReactTable columns={rateCols} data={(data.rate_history ?? []) as Row[]}/>
			</Card>
		</div>
	)
}

export default LeaderCustomerDetail
