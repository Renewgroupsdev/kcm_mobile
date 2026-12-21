import { Photo, TransferLine } from '@/domain/models';
import { GatePassView, RepairView, ReturnableView, TransferView } from '@/domain/models/views';

export interface TransferInput { fromStoreId: string; toStoreId: string; lines: { itemId: string; qty: number }[]; returnable?: boolean; returnDueDate?: string; remark?: string; reason?: string; transporter?: string; vehicleNo?: string }
export interface DispatchInput { photo: Photo; ewayBillNo?: string; transporter?: string; vehicleNo?: string }
export interface ReceiveInput { lines: TransferLine[]; photo?: Photo; remark?: string }

export interface TransferRepository {
  list(status?: string): Promise<TransferView[]>;
  get(id: string): Promise<TransferView>;
  create(input: TransferInput): Promise<TransferView>;
  approve(id: string, action: 'APPROVE' | 'REJECT', remark?: string): Promise<TransferView>;
  /** Needs e-way bill no. when the transfer value is above the limit. Creates a 1-day gate pass. */
  dispatch(id: string, input: DispatchInput): Promise<TransferView>;
  receive(id: string, input: ReceiveInput): Promise<TransferView>;
  gatePass(id: string): Promise<GatePassView>;
  /** The gate-pass QR holds the gate pass id / number. */
  gatePassByQr(code: string): Promise<GatePassView>;
  returnables(overdueOnly?: boolean): Promise<ReturnableView[]>;
  repairs(status?: string): Promise<RepairView[]>;
  decidePurchaseRequest(id: string, action: 'APPROVE' | 'REJECT', remark?: string): Promise<unknown>;
}
