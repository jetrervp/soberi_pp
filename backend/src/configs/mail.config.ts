import { ConfigService } from '@nestjs/config';
import { MailerOptions } from '@nestjs-modules/mailer';

export const getMailConfig = (config: ConfigService): MailerOptions => {
  const localHost = config.get<string>('MAIL_HOST');
  const user = config.get<string>('MAIL_USER') ?? 'soberistore@yandex.ru';
  const password = config.get<string>('MAIL_PASSWORD');
  return {
    transport: {
      host: localHost ?? 'smtp.yandex.ru',
      port: Number(config.get('MAIL_PORT') ?? 465),
      secure: config.get('MAIL_SECURE', 'true') === 'true',
      ...(password && { auth: { user, pass: password } }),
    },
    defaults: { from: config.get('MAIL_FROM') ?? `"Собери" <${user}>` },
  };
};
