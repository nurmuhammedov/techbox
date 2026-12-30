import {ROLE_LABEL, ROLE_LIST} from 'constants/roles'
import {ILogin, IRole, IUser} from 'interfaces/authentication.interface'
import {menu} from 'configurations/menu'
import {IMenuItem} from 'interfaces/configuration.interface'


function buildUser(userData: ILogin | undefined): IUser | null {
	if (!userData) return null
	return {
		fullName: userData?.fullname || userData?.username || '',
		roleLabel: [ROLE_LIST.ADMIN, ROLE_LIST.EMPLOYEE, ROLE_LIST.HEAD_DEPARTMENT].includes(userData?.role?.value) ? ROLE_LABEL[userData?.role?.value] : userData?.role?.label ?? 'Employee',
		role: userData?.role?.value ?? ROLE_LIST.EMPLOYEE,
		categories: userData?.role?.categories ?? []
	}
}

// Sidebar va start sahifa bitta qoidadan foydalanadi: admin/kadr — rol bo'yicha, xodim — rol + kategoriya
const pickOnlyAllowedMenu = (menuItem: IMenuItem, role: IRole, categories: string[]) => {
	const isAllowedRole = !!menuItem.allowedRoles?.includes(role)
	if (role === ROLE_LIST.ADMIN || role === ROLE_LIST.HEAD_DEPARTMENT) {
		return isAllowedRole
	}
	const category = menuItem.category ?? menuItem.id
	const isAllowedPermission = category ? [category].flat().some(c => categories.includes(c)) : true
	// vehicle expenses also live in the Logistika menu, so its users do not get them twice
	if (menuItem.id === 'accounting' && categories.includes('logistics')) return false
	return isAllowedRole && isAllowedPermission
}

const sortMenu = (a: IMenuItem, b: IMenuItem, role: IRole) => {
	const orderA = a?.order?.[role] ?? 999
	const orderB = b?.order?.[role] ?? 999
	return orderA - orderB
}

const allowedMenu = (role?: IRole, categories: string[] = []): IMenuItem[] => {
	if (!role) return []
	return menu
		.filter((menuItem) => pickOnlyAllowedMenu(menuItem, role, categories))
		.sort((a, b) => sortMenu(a, b, role))
}

// Start sahifa — sidebar'dagi birinchi band (bo'limli bandda uning birinchi sahifasi)
const routeByRole = (role?: IRole, categories: string[] = []): string => {
	const first = allowedMenu(role, categories)[0]
	if (!first) return '/login'
	return first.items?.[0]?.href ?? first.href
}

export {
	allowedMenu,
	buildUser,
	routeByRole
}