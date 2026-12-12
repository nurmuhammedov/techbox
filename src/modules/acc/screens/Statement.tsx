import {Button, Card, Input, NumberFormattedInput, PageTitle, ReactTable, Select} from 'components'
import {Plus} from 'assets/icons'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAppContext, useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import {useEffect, useMemo, useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {Column} from 'react-table'
import {DateRange, FilterRow} from '../components/Filters'
import {API, cur, date, isLeader, money, num, Page, StatCard, Stats, StatusBadge} from '../helpers'

type Row = Record<string, any> & {id: string | number}
const big = (v: unknown) => <span style={{fontSize: '1.375rem'}}>{cur(v ?? 0)}</span>

const Statement = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {paramsObject: {start_date, end_date}} = useSearchParams()
	const {data, isPending, refetch} = useData<Row>(`${API}/receivables/${id}/statement`, !!id, {start_date, end_date})
	const {user} = useAppContext()
	const [limit, setLimit] = useState('')
	const [limitReason, setLimitReason] = useState('')
	const {data: sellerList = []} = useData<Row[]>(`${API}/sellers/select`, isLeader(user))
	const sellerOpts = [{value: '', label: 'Biriktirilmagan'}, ...(sellerList as Row[]).map(x => ({value: x.value, label: x.label}))]
	const assigned = (data?.sellers ?? [])[0]?.id ?? ''
	const saveSeller = (v: unknown) => interceptor.patch(`${API}/receivables/${id}/seller`, {seller: v || null}).then(() => {
		showMessage('Sotuvchi biriktirildi', 'success')
		refetch()
	})
	useEffect(() => setLimit(data?.credit_limit ?? ''), [data?.credit_limit])
	const saveLimit = () => interceptor.patch(`${API}/receivables/${id}/credit-limit`, {
		credit_limit: num(limit) || null,
		reason: limitReason.trim(),
	})
		.then(() => {
			showMessage('Saqlandi', 'success')
			setLimitReason('')
			refetch()
		})
	const over = data?.effective_credit_limit !== null && data?.effective_credit_limit !== undefined && Number(data?.debt) > Number(data?.effective_credit_limit)
	const columns = useMemo<Column<Row>[]>(() => [
		{Header: 'Sana', accessor: (r: Row) => date(r.date)},
		{Header: 'Hujjat / operatsiya', accessor: (r: Row) => `${r.document} · ${r.description}`},
		{Header: 'Sotuv', accessor: (r: Row) => Number(r.debit) ? money(r.debit) : '—'},
		{Header: 'Tushum', accessor: (r: Row) => Number(r.credit) ? money(r.credit) : '—'},
		{Header: 'Qarz qoldig‘i', accessor: (r: Row) => <b>{money(r.balance)}</b>}
	], [])
	const rows = useMemo(() => !data ? [] : (start_date
		? [{id: 'open', date: start_date, document: 'Boshlang‘ich qoldiq', description: '', debit: 0, credit: 0, balance: data.opening_balance}, ...data.rows]
		: data.rows) as Row[], [data, start_date])
	return (
		<Page>
			<PageTitle title={data?.customer?.company_name ?? ''}>
				<div className="flex gap-lg align-center">
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/acc/settle/debts')}>Back</Button>
					<Button theme={BUTTON_THEME.OUTLINE} onClick={() => window.print()}>Chop etish</Button>
					<Button icon={<Plus/>} onClick={() => navigate(`/acc/money/receipts/add?customer=${id}`)}>Kirim qo‘shish</Button>
				</div>
			</PageTitle>
			<Stats>
				<StatCard label="Sotuv" value={big(data?.sales)}/>
				<StatCard label="To‘langan" value={big(data?.paid)}/>
				<StatCard label="Qarzdorlik" value={big(data?.debt)}/>
				<StatCard label="Avans (ortiqcha)" value={big(data?.advance)}/>
				<StatCard label="Holati" value={data ? <StatusBadge status={data.status}/> : '-'}/>
			</Stats>
			<Card screen={false} style={{padding: '1rem 1.25rem', marginBottom: '1rem'}}>
				<div className="flex align-center gap-lg" style={{flexWrap: 'wrap'}}>
					<div style={{flex: 1, minWidth: '16rem'}}>
						<div style={{color: '#64748b', fontSize: '.875rem'}}>Sotuvchi (mijoz bilan ishlaydi)</div>
						{isLeader(user)
							? <div style={{width: '20rem'}}><Select id="seller" options={sellerOpts} value={getSelectValue(sellerOpts, assigned)}
							                                       defaultValue={getSelectValue(sellerOpts, assigned)} handleOnChange={saveSeller}/></div>
							: <b>{(data?.sellers ?? []).map((x: Row) => x.name).join(', ') || '—'}</b>}
					</div>
					<div style={{flex: 1, minWidth: '16rem'}}>
						<div style={{color: '#64748b', fontSize: '.875rem'}}>Qarz limiti {data?.credit_limit === null ? '(umumiy)' : ''}</div>
						<b style={{color: over ? '#b91c1c' : undefined}}>
							{data?.effective_credit_limit !== null && data?.effective_credit_limit !== undefined ? cur(data.effective_credit_limit) : 'Cheklovsiz'}
							{over ? ' — oshib ketgan, yangi sotuv to‘xtatiladi' : ''}
						</b>
					</div>
					{isLeader(user) && <>
						<div style={{width: '14rem'}}><NumberFormattedInput id="credit_limit" placeholder="Mijoz limiti (bo‘sh — umumiy)" value={limit}
						                                                   allowDecimals disableGroupSeparators={false} onChange={(v) => setLimit(v as string)}/></div>
						<div style={{width: '16rem'}}><Input id="limit_reason" type={FIELD.TEXT} placeholder="O‘zgartirish sababi (ixtiyoriy)"
						                                      value={limitReason} onChange={(e) => setLimitReason(e.target.value)}/></div>
						<Button theme={BUTTON_THEME.OUTLINE} onClick={saveLimit}>Limitni saqlash</Button>
					</>}
				</div>
			</Card>
			<Card>
				<FilterRow><b style={{marginRight: 'auto'}}>Akt-sverka</b><DateRange/></FilterRow>
				<ReactTable columns={columns} data={rows} isLoading={isPending}/>
				{data && <div style={{padding: '.8rem 1rem', borderTop: '1px solid var(--gray-pale)'}}>Yakuniy qoldiq: <b>{cur(data.closing_balance)}</b></div>}
			</Card>
			{((data?.credit_limit_history?.length ?? 0) > 0 || (data?.credit_overrides?.length ?? 0) > 0) && (
				<Card screen={false} style={{padding: '1.25rem 1.5rem', marginTop: '1rem'}}>
					<div className="flex justify-between align-center" style={{marginBottom: '.75rem'}}>
						<b style={{color: '#1e293b'}}>Qarz limiti tarixi va limitdan oshishlar</b>
						<Button mini theme={BUTTON_THEME.OUTLINE}
						        onClick={() => navigate(`/acc/staff/penalties/add?subject=customer&customer=${id}&reason=credit_limit`)}>
							Jarima qo‘llash
						</Button>
					</div>
					{(data?.credit_limit_history?.length ?? 0) > 0 && (
						<table style={{width: '100%', borderCollapse: 'collapse', marginBottom: '1rem'}}>
							<thead>
							<tr>
								<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Sana</th>
								<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Avvalgi limit</th>
								<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Yangi limit</th>
								<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Sabab</th>
								<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Kim o‘zgartirdi</th>
							</tr>
							</thead>
							<tbody>
							{(data?.credit_limit_history as Row[]).map((h) => (
								<tr key={`h-${h.id}`}>
									<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{h.date}</td>
									<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>
										{h.old_limit != null ? cur(h.old_limit) : 'Umumiy'}
									</td>
									<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem', fontWeight: 600}}>
										{h.new_limit != null ? cur(h.new_limit) : 'Umumiy'}
									</td>
									<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{h.reason || '—'}</td>
									<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{h.created_by_name || '—'}</td>
								</tr>
							))}
							</tbody>
						</table>
					)}
					{(data?.credit_overrides?.length ?? 0) > 0 && (
						<>
							<div style={{fontSize: '.85rem', fontWeight: 600, color: '#991b1b', marginBottom: '.4rem'}}>Limitdan oshgan sotuv ruxsatlari</div>
							<table style={{width: '100%', borderCollapse: 'collapse'}}>
								<thead>
								<tr>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Sana</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Qarz</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Limit</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Sotuv</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Sabab</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Ruxsat berdi</th>
								</tr>
								</thead>
								<tbody>
								{(data?.credit_overrides as Row[]).map((o) => (
									<tr key={`o-${o.id}`}>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{o.date}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{cur(o.debt)}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{cur(o.credit_limit)}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{cur(o.sale_amount)}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{o.reason}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.875rem'}}>{o.created_by_name || '—'}</td>
									</tr>
								))}
								</tbody>
							</table>
						</>
					)}
				</Card>
			)}
		</Page>
	)
}

export default Statement
