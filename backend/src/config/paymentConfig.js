const VALID_PAYMENT_MODES = ['demo', 'production'];

export const getPaymentMode = () => {
  const raw = process.env.PAYMENT_MODE ? process.env.PAYMENT_MODE.trim().toLowerCase() : '';

  if (raw) {
    if (!VALID_PAYMENT_MODES.includes(raw)) {
      throw new Error(
        `Invalid PAYMENT_MODE '${process.env.PAYMENT_MODE}'. Supported modes: ${VALID_PAYMENT_MODES.join(', ')}.`
      );
    }
    return raw;
  }

  // Fail-safe default: production environments default to 'production' mode
  return process.env.NODE_ENV === 'production' ? 'production' : 'demo';
};

export const isDemoPaymentMode = () => getPaymentMode() === 'demo';

export const getPaymentGatewayConfig = () => {
  const provider = process.env.PAYMENT_GATEWAY_PROVIDER
    ? process.env.PAYMENT_GATEWAY_PROVIDER.trim()
    : '';
  const webhookSecret = process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET
    ? process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET.trim()
    : '';

  return {
    provider,
    webhookSecret,
    isConfigured: Boolean(provider && webhookSecret.length >= 16),
  };
};

export const getPublicPaymentConfig = () => {
  const mode = getPaymentMode();
  const gateway = getPaymentGatewayConfig();

  if (mode === 'demo') {
    return {
      mode: 'demo',
      demoEnabled: true,
      gatewayConfigured: false,
      gatewayProvider: 'DEMO_SANDBOX',
      notice:
        'Demo Payment – No Real Money Will Be Charged. This is a simulated transaction for demonstration and academic evaluation.',
    };
  }

  return {
    mode: 'production',
    demoEnabled: false,
    gatewayConfigured: gateway.isConfigured,
    gatewayProvider: gateway.isConfigured ? gateway.provider : null,
    notice: gateway.isConfigured
      ? `Payments are processed securely via ${gateway.provider}.`
      : 'Online payment processing is currently unavailable because no production payment gateway is configured.',
  };
};
