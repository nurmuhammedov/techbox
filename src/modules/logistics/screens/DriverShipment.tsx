import {Button, Input, Loader, NumberFormattedInput, PageTitle, Select} from 'components'
import {BUTTON_THEME, FIELD} from 'constants/fields'
import {useDetail} from 'hooks'
import interceptor from 'libraries/interceptor'
import {useState} from 'react'
import {useNavigate, useParams} from 'react-router-dom'
import {showMessage} from 'utilities/alert'
import {getSelectValue} from 'utilities/common'
import DriverNav from '../components/DriverNav'
import SignaturePad from '../components/SignaturePad'
import {date, PAGE_BODY, RETURN_REASONS, ShipmentBadge} from '../helpers'

type Row = Record<string, any>

const CARD = {padding: '1rem 1.25rem', background: '#fff', border: '1px solid var(--gray-pale)', borderRadius: '.75rem'}
const MUTED = {color: '#64748b', fontSize: '.875rem'}

const DriverShipment = () => {
	const {id} = useParams()
	const navigate = useNavigate()
	const {data: shipment, isPending, refetch} = useDetail<Row>('logistics/driver/shipments/', id)
	const [signature, setSignature] = useState<string | null>(null)
	const [boxCount, setBoxCount] = useState<string>('')
	const [comment, setComment] = useState('')
	const [receiverName, setReceiverName] = useState('')
	const [clientSignature, setClientSignature] = useState<string | null>(null)
	const [returnReason, setReturnReason] = useState<string>('')
	const [rejectMode, setRejectMode] = useState(false)
	const [busy, setBusy] = useState(false)

	if (isPending || !shipment) return <Loader/>

	const canAccept = ['new', 'packed', 'loading_queue'].includes(shipment.status)
	const canStart = shipment.status === 'loaded'
	const canDeliver = shipment.status === 'in_transit'
	const canReject = ['loaded', 'in_transit'].includes(shipment.status)
	const phone = shipment.client_factory?.phone || shipment.phone || shipment.customer?.phone
	const mapsUrl = shipment.client_factory?.google_maps_url
	const address = shipment.client_factory?.address || shipment.destination_address

	const accept = () => {
		if (!signature) return showMessage('Imzo qo‘ying', 'error')
		setBusy(true)
		interceptor.post(`logistics/driver/shipments/${id}/accept`, {
			signature,
			box_count: Number(boxCount || shipment.quantity || 1),
			comment,
		}).then(() => {
			showMessage('Yuk qabul qilindi', 'success')
			setSignature(null)
			setComment('')
			return refetch()
		}).finally(() => setBusy(false))
	}

	const startTransit = () => {
		setBusy(true)
		interceptor.post(`logistics/driver/shipments/${id}/start-transit`, {comment})
			.then(() => {
				showMessage('Yo‘lga chiqildi, oq yo‘l!', 'success')
				return refetch()
			})
			.finally(() => setBusy(false))
	}

	const deliver = () => {
		setBusy(true)
		interceptor.post(`logistics/driver/shipments/${id}/deliver`, {
			receiver_name: receiverName,
			client_signature: clientSignature,
			comment,
		}).then(() => {
			showMessage('Yetkazildi', 'success')
			return refetch()
		}).finally(() => setBusy(false))
	}

	const reject = () => {
		if (!returnReason) return showMessage('Qaytarish sababini tanlang', 'error')
		setBusy(true)
		interceptor.post(`logistics/driver/shipments/${id}/reject`, {
			return_reason: returnReason,
			comment,
		}).then(() => {
			showMessage('Qaytarildi sifatida saqlandi', 'success')
			setRejectMode(false)
			return refetch()
		}).finally(() => setBusy(false))
	}

	return (
		<div className="flex flex-col gap-md" style={PAGE_BODY}>
			<PageTitle>
				<Button theme={BUTTON_THEME.OUTLINE} onClick={() => navigate('/driver/trips')}>Orqaga</Button>
			</PageTitle>

			<div className="flex flex-col gap-sm" style={CARD}>
				<div className="flex justify-between align-center gap-md">
					<b style={{fontSize: '1.125rem'}}>{shipment.shipment_number}</b>
					<ShipmentBadge status={shipment.status}/>
				</div>
				<span>{shipment.customer?.company_name || '-'}</span>
				{shipment.client_factory?.name && <span style={MUTED}>Zavod: {shipment.client_factory.name}</span>}
				{address && <span style={MUTED}>Manzil: {address}</span>}
				<span style={MUTED}>
					{[date(shipment.planned_date), shipment.quantity ? `${shipment.quantity} dona` : null].filter(Boolean).join(' · ')}
				</span>
				{(phone || mapsUrl) && (
					<div className="flex gap-lg" style={{fontSize: '.9375rem'}}>
						{phone && <a href={`tel:${String(phone).replace(/[^\d+]/g, '')}`}>{phone}</a>}
						{mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer">Xaritada ochish</a>}
					</div>
				)}
			</div>

			{canAccept && (
				<div className="flex flex-col gap-md" style={CARD}>
					<b>Yukni qabul qilish</b>
					<span style={MUTED}>Yukni sanab, imzo qo‘yib qabul qiling.</span>
					<NumberFormattedInput
						id="box_count"
						label="Qabul qilingan soni"
						placeholder={String(shipment.quantity || 1)}
						value={boxCount}
						allowDecimals={false}
						onChange={(v) => setBoxCount(v as string)}
					/>
					<Input id="accept_comment" type={FIELD.TEXT} label="Izoh" value={comment} onChange={(e) => setComment(e.target.value)}/>
					<SignaturePad onChange={setSignature}/>
					<Button disabled={busy} onClick={accept}>Qabul qildim</Button>
				</div>
			)}

			{canStart && (
				<div className="flex flex-col gap-md" style={CARD}>
					<b>Yo‘lga chiqish</b>
					<Button disabled={busy} onClick={startTransit}>Yo‘lga chiqdim</Button>
				</div>
			)}

			{canDeliver && !rejectMode && (
				<div className="flex flex-col gap-md" style={CARD}>
					<b>Mijozga topshirish</b>
					<Input id="receiver_name" type={FIELD.TEXT} label="Qabul qiluvchi F.I.Sh" value={receiverName}
					       onChange={(e) => setReceiverName(e.target.value)}/>
					<Input id="deliver_comment" type={FIELD.TEXT} label="Izoh" value={comment} onChange={(e) => setComment(e.target.value)}/>
					<SignaturePad hint="Mijoz shu yerga imzo chekadi" onChange={setClientSignature}/>
					<div className="flex gap-md">
						<Button style={{flex: 1}} disabled={busy} onClick={deliver}>Yetkazildi</Button>
						{canReject && <Button style={{flex: 1}} theme={BUTTON_THEME.DANGER_OUTLINE} onClick={() => setRejectMode(true)}>Qabul qilmadi</Button>}
					</div>
				</div>
			)}

			{canReject && rejectMode && (
				<div className="flex flex-col gap-md" style={CARD}>
					<b>Qabul qilmadi (qaytarish)</b>
					<Select
						id="return_reason"
						label="Qaytarish sababi"
						options={RETURN_REASONS}
						value={getSelectValue(RETURN_REASONS, returnReason)}
						defaultValue={getSelectValue(RETURN_REASONS, returnReason)}
						handleOnChange={(v) => setReturnReason(String(v ?? ''))}
					/>
					<Input id="reject_comment" type={FIELD.TEXT} label="Izoh" value={comment} onChange={(e) => setComment(e.target.value)}/>
					<div className="flex gap-md">
						<Button style={{flex: 1}} theme={BUTTON_THEME.OUTLINE} onClick={() => setRejectMode(false)}>Bekor qilish</Button>
						<Button style={{flex: 1}} disabled={busy} onClick={reject}>Tasdiqlash</Button>
					</div>
				</div>
			)}

			<DriverNav/>
		</div>
	)
}

export default DriverShipment
