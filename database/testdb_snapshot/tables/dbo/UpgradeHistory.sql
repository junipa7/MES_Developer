SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[UpgradeHistory] (
    [HistoryID] int IDENTITY(1, 1) NOT NULL,
    [FileID] int NOT NULL,
    [Version] smallint NOT NULL,
    [Data] varchar(max) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventDate] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_UpgradeHistory] PRIMARY KEY CLUSTERED ([HistoryID] ASC)
);
GO
