import { registry, SCREEN } from '@/core/navigation';
import { P } from '@/core/permissions/permissions';
import { ApprovalInboxScreen } from '@/modules/accounts/screens/ApprovalInboxScreen';
import {
  DieselIssueScreen, GatePassScreen, GrnCreateScreen, GrnListScreen, IssueScreen, ItemDetailScreen, PrDetailScreen, PurchaseCreateScreen, PurchaseListScreen, RepairsScreen, ReturnablesScreen, ReturnScreen, ScanScreen, StockScreen, TransferCreateScreen, TransferDetailScreen, TransferListScreen,
} from './screens';

export * from './screens';

/** Inventory approvals = the shared approval inbox limited to purchase / transfer items. */
const INVENTORY_KINDS = ['PURCHASE', 'TRANSFER'] as const;
function InventoryApprovalsScreen() {
  return ApprovalInboxScreen({ only: [...INVENTORY_KINDS] });
}

export function registerInventoryScreens(): void {
  registry.registerMany([
    // --- Module I2: transfers, gate pass, returnables, repairs, inventory approvals ---
    { id: SCREEN.transfers, component: TransferListScreen, titleKey: 'nav.transfers', icon: 'swap-horizontal', permissions: [P.TRANSFER_REQUEST, P.TRANSFER_APPROVE, P.TRANSFER_DISPATCH, P.TRANSFER_RECEIVE], module: 'inventory', headerShown: false },
    { id: SCREEN.transferCreate, component: TransferCreateScreen, titleKey: 'inv.tr.new', icon: 'swap-horizontal', permissions: [P.TRANSFER_REQUEST], module: 'inventory', headerShown: false },
    { id: SCREEN.transferDetail, component: TransferDetailScreen, titleKey: 'nav.transfers', icon: 'swap-horizontal', permissions: [P.TRANSFER_REQUEST, P.TRANSFER_APPROVE, P.TRANSFER_DISPATCH, P.TRANSFER_RECEIVE], module: 'inventory', headerShown: false },
    { id: SCREEN.gatePass, component: GatePassScreen, titleKey: 'inv.gp.title', icon: 'qrcode', permissions: [P.TRANSFER_REQUEST, P.TRANSFER_APPROVE, P.TRANSFER_DISPATCH, P.TRANSFER_RECEIVE, P.INV_VIEW], module: 'inventory', headerShown: false },
    { id: SCREEN.returnables, component: ReturnablesScreen, titleKey: 'inv.ret.title', icon: 'clock-alert-outline', permissions: [P.INV_VIEW], module: 'inventory', headerShown: false },
    { id: SCREEN.repairs, component: RepairsScreen, titleKey: 'inv.rep.title', icon: 'wrench', permissions: [P.INV_REPAIR, P.INV_VIEW], module: 'inventory', headerShown: false },
    { id: SCREEN.inventoryApprovals, component: InventoryApprovalsScreen, titleKey: 'nav.inventoryApprovals', icon: 'check-decagram', permissions: [P.PURCHASE_APPROVE, P.TRANSFER_APPROVE], module: 'inventory', headerShown: false },
    { id: SCREEN.prDetail, component: PrDetailScreen, titleKey: 'nav.purchase', icon: 'cart-outline', permissions: [P.PURCHASE_APPROVE, P.INV_PURCHASE_REQ], module: 'inventory', headerShown: false },
    // --- Module I1: stock lookup, scan & issue, return, diesel, purchase request, goods receipt ---
    { id: SCREEN.scan, component: ScanScreen, titleKey: 'nav.scan', icon: 'barcode-scan', permissions: [P.INV_ISSUE, P.INV_RETURN], module: 'inventory', headerShown: false },
    { id: SCREEN.stock, component: StockScreen, titleKey: 'nav.stock', icon: 'warehouse', permissions: [P.INV_VIEW], module: 'inventory', headerShown: false },
    { id: SCREEN.itemDetail, component: ItemDetailScreen, titleKey: 'nav.stock', icon: 'package-variant', permissions: [P.INV_VIEW], module: 'inventory', headerShown: false },
    { id: SCREEN.issue, component: IssueScreen, titleKey: 'inv.issue', icon: 'arrow-up-bold', permissions: [P.INV_ISSUE], module: 'inventory', headerShown: false },
    { id: SCREEN.returnItem, component: ReturnScreen, titleKey: 'inv.return', icon: 'arrow-down-bold', permissions: [P.INV_RETURN], module: 'inventory', headerShown: false },
    { id: SCREEN.dieselIssue, component: DieselIssueScreen, titleKey: 'inv.dieselIssue', icon: 'gas-station', permissions: [P.INV_DIESEL], module: 'inventory', headerShown: false },
    { id: SCREEN.purchase, component: PurchaseListScreen, titleKey: 'nav.purchase', icon: 'cart-outline', permissions: [P.INV_PURCHASE_REQ, P.PURCHASE_APPROVE], module: 'inventory', headerShown: false },
    { id: SCREEN.prCreate, component: PurchaseCreateScreen, titleKey: 'inv.pr.new', icon: 'cart-plus', permissions: [P.INV_PURCHASE_REQ], module: 'inventory', headerShown: false },
    { id: SCREEN.grnList, component: GrnListScreen, titleKey: 'inv.grn.title', icon: 'package-down', permissions: [P.INV_GRN], module: 'inventory', headerShown: false },
    { id: SCREEN.grnCreate, component: GrnCreateScreen, titleKey: 'inv.grn.title', icon: 'package-down', permissions: [P.INV_GRN], module: 'inventory', headerShown: false },
  ]);
}
