SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[LastSerial] (
    [YearMonth] char(6) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [SerialType] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [MaxSerial] smallint NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_LastSerial] PRIMARY KEY CLUSTERED ([YearMonth] ASC, [SerialType] ASC)
);
GO
