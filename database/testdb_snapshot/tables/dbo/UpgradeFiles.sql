SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[UpgradeFiles] (
    [FileName] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Version] smallint NULL,
    [Data] varbinary(max) NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_UpgradeFiles] PRIMARY KEY CLUSTERED ([FileName] ASC)
);
GO
