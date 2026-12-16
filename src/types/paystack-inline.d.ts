declare module "@paystack/inline-js" {
  type Callbacks = { onSuccess?: () => void; onCancel?: () => void; onError?: (error: { message: string }) => void };
  export default class PaystackPop {
    resumeTransaction(accessCode: string, callbacks?: Callbacks): unknown;
  }
}
