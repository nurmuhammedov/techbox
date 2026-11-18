import {Button, DatePicker, Form, Input, Modal, NumberFormattedInput, Select} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useData, useSearchParams} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useEffect, useState} from 'react'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import {API, cur, num, PAYMENT_METHODS, today} from '../helpers'

type Row = Record<string, any>

// Tasdiqlangan chiqimni (to'liq yoki qisman) to'lash: ?modal=pay&target=<expense id>
const PayModal = ({onDone}: {onDone: () => void}) => {
	const {paramsObject: {modal, target}, removeParams} = useSearchParams()
	const open = modal === 'pay' && !!target
	const {data: e} = useData<Row>(`${API}/expenses/${target}`, open)
	const {data: accounts = []} = useData<Row[]>(`${API}/accounts/select`, open, {currency: e?.currency})
	const left = e ? Number(e.amount) - Number(e.paid_amount) : 0
	const [f, setF] = useState<Row>({})
	const [busy, setBusy] = useState(false)
	useEffect(() => {
		if (e) setF({amount: String(left), date: today(), payment_method: e.payment_method || undefined, account: e.account || undefined, document_number: ''})
	}, [e]) // eslint-disable-line
	const close = () => removeParams('modal', 'target')
	const opts = (accounts as Row[]).map(a => ({value: a.value, label: `${a.label} · ${cur(a.balance, a.currency)}`}))
	const submit = () => {
		setBusy(true)
		interceptor.post(`${API}/expenses/${target}/payments`, {...f, amount: num(f.amount)})
			.then(() => {
				showMessage('To‘lov saqlandi', 'success')
				onDone()
				close()
			})
			.finally(() => setBusy(false))
	}
	return (
		<Modal title={e ? `${e.number} · to‘lov` : 'To‘lov'} id="pay" onClose={close} style={{width: '56rem', height: '34rem'}}>
			{e && <Form className="grid gap-xl" onSubmit={(ev) => {
				ev.preventDefault()
				submit()
			}}>
				<div className="span-12" style={{color: '#475569'}}>
					{e.description} · {e.supplier_name || e.counterparty || ''} — summa {cur(e.amount, e.currency)}, to‘langan {cur(e.paid_amount, e.currency)}, qoldiq <b>{cur(left, e.currency)}</b>
				</div>
				<div className="span-6"><NumberFormattedInput id="pay-amount" label="To‘lov summasi *" value={f.amount ?? ''} allowDecimals
				                                               disableGroupSeparators={false} onChange={(v) => setF({...f, amount: v})}/></div>
				<div className="span-6"><DatePicker id="pay-date" label="To‘lov sanasi *" value={f.date ?? null} onChange={(v) => setF({...f, date: v})}/></div>
				<div className="span-6"><Select id="pay-account" label="Kassa / bank hisobi *" options={opts} value={getSelectValue(opts, f.account)}
				                               defaultValue={getSelectValue(opts, f.account)} handleOnChange={(v) => setF({...f, account: v})}/></div>
				<div className="span-6"><Select id="pay-method" label="To‘lov usuli *" options={PAYMENT_METHODS} value={getSelectValue(PAYMENT_METHODS, f.payment_method)}
				                               defaultValue={getSelectValue(PAYMENT_METHODS, f.payment_method)} handleOnChange={(v) => setF({...f, payment_method: v})}/></div>
				<div className="span-6"><Input id="pay-doc" label="Hujjat raqami" value={f.document_number ?? ''} onChange={(ev) => setF({...f, document_number: ev.target.value})}/></div>
				<div className="span-12 flex justify-end gap-lg">
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} onClick={close}>Bekor qilish</Button>
					<Button type={FIELD.SUBMIT} disabled={busy || !f.account || !f.payment_method || !Number(num(f.amount))}>To‘lash</Button>
				</div>
			</Form>}
		</Modal>
	)
}

export default PayModal
