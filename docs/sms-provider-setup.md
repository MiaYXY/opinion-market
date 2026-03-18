# SMS Provider Setup

Opinion Market phone login uses a provider-based SMS abstraction selected with `SMS_PROVIDER`.

## Alibaba Cloud SMS

Set the following in `.env.local`:

```env
SMS_PROVIDER=aliyun
ALIYUN_ACCESS_KEY_ID=your-access-key-id
ALIYUN_ACCESS_KEY_SECRET=your-access-key-secret
ALIYUN_SMS_SIGN_NAME=your-sms-sign
ALIYUN_SMS_TEMPLATE_CODE=your-template-code
```

The Alibaba Cloud template should accept a `code` variable.

## Tencent Cloud SMS

Set the following in `.env.local`:

```env
SMS_PROVIDER=tencent
TENCENT_SECRET_ID=your-secret-id
TENCENT_SECRET_KEY=your-secret-key
TENCENT_SMS_APP_ID=your-app-id
TENCENT_SMS_SIGN=your-sms-sign
TENCENT_SMS_TEMPLATE_ID=your-template-id
```

The Tencent Cloud template should support two parameters:

1. Verification code
2. Expiration time in minutes
