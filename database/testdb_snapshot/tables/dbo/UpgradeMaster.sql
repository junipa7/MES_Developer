SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[UpgradeMaster] (
    [FileName] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Type] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [FileID] int IDENTITY(1, 1) NOT NULL,
    [HistoryID] int NOT NULL,
    [IsUse] char(1) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [EventDate] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_UpgradeMaster] PRIMARY KEY CLUSTERED ([FileName] ASC)
);
GO
