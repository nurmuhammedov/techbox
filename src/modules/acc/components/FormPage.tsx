import {Button, Card, DatePicker, FileUpLoader, Form, Input, NumberFormattedInput, PageTitle, Select} from 'components'
import {Plus} from 'assets/icons'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useAdd, useData, useDetail, useUpdate} from 'hooks'
import {ISelectOption} from 'interfaces/form.interface'
import {Trash2} from 'lucide-react'
import {ReactNode, useEffect, useMemo, useState} from 'react'
import {Controller, useForm, useWatch} from 'react-hook-form'
import {useNavigate} from 'react-router-dom'
import {getSelectValue} from 'utilities/common'
import {cur, isoDate, Page} from '../helpers'

type Row = Record<string, any>

export interface IFormField {
	name: string
	label: string
	type?: 'text' | 'number' | 'date' | 'select' | 'file'
	required?: boolean
	options?: ISelectOption[]
	source?: {endpoint: string, label: (row: Row) => string}
	span?: number
	disabled?: boolean
	placeholder?: string
}

interface IProperties {
	title: string
	endpoint: string
	id?: string | number
	fields: IFormField[] | ((values: Row) => IFormField[])
	defaults: Row
	toForm?: (detail: Row) => Row
	toPayload?: (values: Row) => Row
	aside?: (values: Row) => ReactNode
	// under the fields card: e.g. the table that splits a receipt over orders
	below?: (values: Row) => ReactNode
	// adds "Save as draft"; the payload then carries as_draft: true
	draft?: boolean
	// allows queuing multiple items and submitting them in one batch
	multi?: boolean
	onQueued?: () => void
	submitLabel?: string
	back: string
}

const SourceSelect = ({field, value, onChange, error}: {field: IFormField, value: unknown, onChange: (v: unknown) => void, error?: string}) => {
	const {data = []} = useData<Row[]>(field.source?.endpoint ?? '', !!field.source)
	const options = useMemo<ISelectOption[]>(
		() => field.options ?? (data as Row[]).map(r => 'value' in r ? {value: r.value, label: r.label} : {value: r.id, label: field.source!.label(r)}),
		[data, field]
	)
	return (
		<Select
			id={field.name}
			label={field.label}
			options={options}
			error={error}
			disabled={field.disabled}
			value={getSelectValue(options, value as string)}
			defaultValue={getSelectValue(options, value as string)}
			handleOnChange={(e) => onChange(e)}
		/>
	)
}

// The Add client page layout: back and save in the top bar, the fields in one card, 3 per row
const FormPage = ({title, endpoint, id, fields, defaults, toForm, toPayload, aside, below, draft, multi, onQueued, submitLabel = 'Save', back}: IProperties) => {
	const navigate = useNavigate()
	const {mutateAsync: add, isPending: isAdding} = useAdd(endpoint)
	const {mutateAsync: update, isPending: isUpdating} = useUpdate(`${endpoint}/`, id, 'patch')
	const {data: detail} = useDetail<Row>(`${endpoint}/`, id, !!id)
	const {handleSubmit, control, reset, setError, formState: {errors}} = useForm<Row>({defaultValues: defaults})
	const values = useWatch({control}) as Row
	const [queue, setQueue] = useState<{payload: Row, date?: string, title?: string, amount: number, currency?: string}[]>([])
	// a number field holds "1 200 000"; the payload sends it bare
	const list = typeof fields === 'function' ? fields(values) : fields

	useEffect(() => {
		if (id && detail) reset({...defaults, ...(toForm ? toForm(detail) : detail)})
	}, [id, detail]) // eslint-disable-line

	const buildCleaned = (raw: Row): Row | null => {
		let missing = false
		list.forEach(f => {
			const v = raw[f.name]
			if (f.required && (v === undefined || v === null || v === '')) {
				setError(f.name, {message: 'Majburiy maydon'})
				missing = true
			}
		})
		if (missing) return null
		const cleaned: Row = {}
		list.forEach(f => {
			let v = raw[f.name]
			if (f.disabled) return
			if (f.type === 'date') v = isoDate(v)
			if (f.type === 'number' && v !== '' && v !== null && v !== undefined) v = String(v).replace(/\s/g, '')
			if (f.type === 'file') v = v && typeof v === 'object' ? v.id : v ?? null
			if (v === undefined) return
			if (v === '' && f.type !== 'text' && f.type !== undefined) v = null
			cleaned[f.name] = v
		})
		return cleaned
	}

	const addToQueue = (raw: Row) => {
		const cleaned = buildCleaned(raw)
		if (!cleaned) return
		const payload = toPayload ? toPayload(cleaned) : cleaned
		setQueue(prev => [...prev, {
			payload,
			date: cleaned.date,
			title: cleaned.description || cleaned.document_number || cleaned.comment || cleaned.purpose || '',
			amount: Number(cleaned.amount || 0),
			currency: cleaned.currency || 'uzs',
		}])
		reset({
			...defaults,
			date: raw.date ?? defaults.date,
			currency: raw.currency ?? defaults.currency,
			payment_method: raw.payment_method ?? defaults.payment_method,
			account: raw.account ?? defaults.account,
			source: raw.source ?? defaults.source,
			category: raw.category ?? defaults.category,
		})
		onQueued?.()
	}

	const onSubmit = (raw: Row, asDraft = false) => {
		const hasCurrentInput = raw.amount !== '' && raw.amount !== null && raw.amount !== undefined
		if (!id && multi && queue.length > 0 && !hasCurrentInput) {
			const batch = queue.map(q => ({...q.payload, ...(draft ? {as_draft: asDraft} : {})}))
			add(batch).then(() => navigate(back))
			return
		}
		const cleaned = buildCleaned(raw)
		if (!cleaned) return
		const item = {...(toPayload ? toPayload(cleaned) : cleaned), ...(draft ? {as_draft: asDraft} : {})}
		if (!id && multi && queue.length > 0) {
			const batch = [...queue.map(q => ({...q.payload, ...(draft ? {as_draft: asDraft} : {})})), item]
			add(batch).then(() => navigate(back))
			return
		}
		const request = id ? update(item) : add(item)
		request.then(() => navigate(back))
	}

	const render = (f: IFormField) => {
		const label = f.required ? `${f.label} *` : f.label
		return (
			<div key={f.name} className={`span-${f.span ?? 4}`}>
				<Controller
					name={f.name}
					control={control}
					render={({field: {value, onChange, onBlur, ref}}) => {
						const error = errors?.[f.name]?.message as string | undefined
						if (f.type === 'select') return <SourceSelect field={{...f, label}} value={value} onChange={onChange} error={error}/>
						if (f.type === 'date') {
							return <DatePicker ref={ref} id={f.name} label={label} value={value ?? null} onBlur={onBlur}
							                   onChange={onChange} error={error} disabled={f.disabled}/>
						}
						if (f.type === 'number') {
							return <NumberFormattedInput id={f.name} label={label} value={value ?? ''} onBlur={onBlur}
							                             onChange={onChange} error={error} allowDecimals={true} disabled={f.disabled}
							                             disableGroupSeparators={false} placeholder={f.placeholder}/>
						}
						if (f.type === 'file') {
							return <FileUpLoader id={f.name} ref={ref} url="attachments/create" type="image" label={label}
							                     value={value ?? null} onBlur={onBlur} onChange={onChange} error={error}/>
						}
						return <Input id={f.name} type={FIELD.TEXT} label={label} value={value ?? ''} onBlur={onBlur}
						              onChange={onChange} error={error} disabled={f.disabled} placeholder={f.placeholder}/>
					}}
				/>
			</div>
		)
	}

	const saving = id ? isUpdating : isAdding
	return (
		<Page>
			<PageTitle title={title}>
				<div className="flex justify-center gap-lg align-center">
					<Button onClick={() => navigate(back)} theme={BUTTON_THEME.OUTLINE}>Back</Button>
					{draft && <Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} disabled={saving}
					                  onClick={handleSubmit((v) => onSubmit(v, true))}>Qoralama</Button>}
					<Button type={FIELD.BUTTON} theme={BUTTON_THEME.PRIMARY} disabled={saving} onClick={handleSubmit((v) => onSubmit(v))}>{submitLabel}</Button>
				</div>
			</PageTitle>
			<div className="flex gap-lg flex-1" style={{minHeight: 0, overflowY: 'auto'}}>
				<div className="flex flex-col gap-lg" style={{flex: 1, minWidth: 0}}>
					<Card screen={!below && queue.length === 0} style={{padding: '1.5rem'}}>
						<Form style={{flex: 0}} className="grid gap-xl" onSubmit={e => e.preventDefault()}>
							{list.map(render)}
						</Form>
						{!id && multi && (
							<div className="flex justify-end" style={{marginTop: '1.25rem'}}>
								<Button type={FIELD.BUTTON} theme={BUTTON_THEME.OUTLINE} icon={<Plus/>} onClick={handleSubmit(addToQueue)}>
									Ro‘yxatga qo‘shish
								</Button>
							</div>
						)}
					</Card>
					{below?.(values)}
					{!id && multi && queue.length > 0 && (
						<Card screen={false} style={{padding: '1.25rem 1.5rem'}}>
							<div className="flex justify-between align-center" style={{marginBottom: '.75rem'}}>
								<b style={{color: '#1e293b'}}>Saqlash uchun tayyor ({queue.length} ta)</b>
								<span style={{color: '#475569', fontSize: '.9rem'}}>
									Jami: <b>{cur(queue.reduce((s, q) => s + q.amount, 0), queue[0]?.currency || 'uzs')}</b>
								</span>
							</div>
							<table style={{width: '100%', borderCollapse: 'collapse'}}>
								<thead>
								<tr>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>#</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Sana</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Tavsif / hujjat</th>
									<th style={{textAlign: 'left', padding: '.5rem .6rem', fontSize: '.75rem', color: '#64748b'}}>Summa</th>
									<th style={{width: '3rem'}}/>
								</tr>
								</thead>
								<tbody>
								{queue.map((q, idx) => (
									<tr key={idx}>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.9rem'}}>{idx + 1}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.9rem'}}>{q.date || '-'}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.9rem'}}>{q.title || '-'}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', fontSize: '.9rem'}}>{cur(q.amount, q.currency)}</td>
										<td style={{padding: '.5rem .6rem', borderTop: '1px solid #e2e8f0', textAlign: 'right'}}>
											<button type="button" onClick={() => setQueue(prev => prev.filter((_, i) => i !== idx))}
											        style={{background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444'}}>
												<Trash2 size={16}/>
											</button>
										</td>
									</tr>
								))}
								</tbody>
							</table>
						</Card>
					)}
				</div>
				{aside && <Card screen={false} style={{padding: '1.5rem', width: '26rem', flexShrink: 0, alignSelf: 'flex-start'}}>{aside(values)}</Card>}
			</div>
		</Page>
	)
}

export default FormPage
