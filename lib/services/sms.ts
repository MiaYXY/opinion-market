import * as Dysmsapi20170525 from "@alicloud/dysmsapi20170525";
import * as OpenApi from "@alicloud/openapi-client";
import * as tencentcloud from "tencentcloud-sdk-nodejs";
import { appLogger } from "@/lib/services/logger";

export interface SMSProvider {
  sendVerificationCode(phone: string, code: string): Promise<void>;
}

type SupportedSmsProvider = "aliyun" | "tencent";

type AliyunConfig = {
  accessKeyId: string;
  accessKeySecret: string;
  signName: string;
  templateCode: string;
};

type TencentConfig = {
  secretId: string;
  secretKey: string;
  smsAppId: string;
  sign: string;
  templateId: string;
};

function hasConfiguredEnv(value: string | undefined) {
  if (!value) {
    return false;
  }

  const normalized = value.trim();

  if (!normalized) {
    return false;
  }

  const placeholderMarkers = [
    "replace-with",
    "example.com",
    "sms-template",
    "secret",
  ];

  return !placeholderMarkers.some((marker) => normalized.includes(marker));
}

function getSelectedProvider(): SupportedSmsProvider | null {
  const provider = process.env.SMS_PROVIDER?.trim().toLowerCase();

  if (provider === "aliyun" || provider === "tencent") {
    return provider;
  }

  return null;
}

function getAliyunConfig(): AliyunConfig | null {
  const accessKeyId = process.env.ALIYUN_ACCESS_KEY_ID;
  const accessKeySecret = process.env.ALIYUN_ACCESS_KEY_SECRET;
  const signName = process.env.ALIYUN_SMS_SIGN_NAME;
  const templateCode = process.env.ALIYUN_SMS_TEMPLATE_CODE;

  if (
    !hasConfiguredEnv(accessKeyId) ||
    !hasConfiguredEnv(accessKeySecret) ||
    !hasConfiguredEnv(signName) ||
    !hasConfiguredEnv(templateCode)
  ) {
    return null;
  }

  return {
    accessKeyId: accessKeyId as string,
    accessKeySecret: accessKeySecret as string,
    signName: signName as string,
    templateCode: templateCode as string,
  };
}

function getTencentConfig(): TencentConfig | null {
  const secretId = process.env.TENCENT_SECRET_ID;
  const secretKey = process.env.TENCENT_SECRET_KEY;
  const smsAppId = process.env.TENCENT_SMS_APP_ID;
  const sign = process.env.TENCENT_SMS_SIGN;
  const templateId = process.env.TENCENT_SMS_TEMPLATE_ID;

  if (
    !hasConfiguredEnv(secretId) ||
    !hasConfiguredEnv(secretKey) ||
    !hasConfiguredEnv(smsAppId) ||
    !hasConfiguredEnv(sign) ||
    !hasConfiguredEnv(templateId)
  ) {
    return null;
  }

  return {
    secretId: secretId as string,
    secretKey: secretKey as string,
    smsAppId: smsAppId as string,
    sign: sign as string,
    templateId: templateId as string,
  };
}

class AliyunSMSProvider implements SMSProvider {
  private readonly client: InstanceType<typeof Dysmsapi20170525.default>;

  constructor(private readonly config: AliyunConfig) {
    this.client = new Dysmsapi20170525.default(
      new OpenApi.Config({
        accessKeyId: config.accessKeyId,
        accessKeySecret: config.accessKeySecret,
        endpoint: "dysmsapi.aliyuncs.com",
      }),
    );
  }

  async sendVerificationCode(phone: string, code: string) {
    const response = await this.client.sendSms(
      new Dysmsapi20170525.SendSmsRequest({
        phoneNumbers: phone,
        signName: this.config.signName,
        templateCode: this.config.templateCode,
        templateParam: JSON.stringify({
          code,
        }),
      }),
    );

    if (response.body?.code !== "OK") {
      throw new Error(
        `Aliyun SMS failed: ${response.body?.message ?? "Unknown error"}`,
      );
    }

    appLogger.info("sms_verification_sent", {
      provider: "aliyun",
      phoneNumber: phone,
      requestId: response.body?.requestId,
      bizId: response.body?.bizId,
    });
  }
}

class TencentSMSProvider implements SMSProvider {
  private readonly client: InstanceType<
    typeof tencentcloud.sms.v20210111.Client
  >;

  constructor(private readonly config: TencentConfig) {
    const SmsClient = tencentcloud.sms.v20210111.Client;

    this.client = new SmsClient({
      credential: {
        secretId: config.secretId,
        secretKey: config.secretKey,
      },
      region: "ap-guangzhou",
      profile: {
        httpProfile: {
          endpoint: "sms.tencentcloudapi.com",
        },
      },
    });
  }

  async sendVerificationCode(phone: string, code: string) {
    const response = await this.client.SendSms({
      SmsSdkAppId: this.config.smsAppId,
      SignName: this.config.sign,
      TemplateId: this.config.templateId,
      TemplateParamSet: [code, "5"],
      PhoneNumberSet: [phone],
    });

    const status = response.SendStatusSet?.[0];

    if (!status || status.Code !== "Ok") {
      throw new Error(
        `Tencent SMS failed: ${status?.Message ?? "Unknown error"}`,
      );
    }

    appLogger.info("sms_verification_sent", {
      provider: "tencent",
      phoneNumber: phone,
      requestId: response.RequestId,
      serialNo: status.SerialNo,
    });
  }
}

function buildSmsProvider(): SMSProvider | null {
  const provider = getSelectedProvider();

  if (provider === "aliyun") {
    const config = getAliyunConfig();
    return config ? new AliyunSMSProvider(config) : null;
  }

  if (provider === "tencent") {
    const config = getTencentConfig();
    return config ? new TencentSMSProvider(config) : null;
  }

  return null;
}

const smsProvider = buildSmsProvider();

export function getConfiguredSmsProviderName() {
  return getSelectedProvider();
}

export function isPhoneAuthConfigured() {
  return Boolean(smsProvider);
}

export async function sendSMSCode(phoneNumber: string, verificationCode: string) {
  if (!smsProvider) {
    throw new Error("SMS provider is not configured.");
  }

  await smsProvider.sendVerificationCode(phoneNumber, verificationCode);
}

export async function sendSmsVerificationCode(
  phoneNumber: string,
  verificationCode: string,
) {
  await sendSMSCode(phoneNumber, verificationCode);
}
