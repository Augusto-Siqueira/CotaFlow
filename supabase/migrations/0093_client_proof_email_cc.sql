-- CotaFlow — e-mails em cópia dos comprovantes, por cliente (ex.: ADM com o
-- Josimar em cópia). Somam-se à cópia fixa do atendimento. Aceita mais de um
-- endereço, separados por ponto e vírgula. Coluna nova na tabela clients: as
-- políticas da tabela continuam valendo.
alter table clients add column if not exists proof_email_cc text;
