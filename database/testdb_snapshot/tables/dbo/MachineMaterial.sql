SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO
CREATE TABLE [dbo].[MachineMaterial] (
    [HistoryKey] int NOT NULL,
    [Seq] smallint NOT NULL,
    [Material] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    [Qty] int NOT NULL,
    [EventTime] datetime NOT NULL,
    [EventUser] varchar(50) COLLATE [Korean_Wansung_CI_AS] NOT NULL,
    CONSTRAINT [PK_MachineMaterial] PRIMARY KEY CLUSTERED ([HistoryKey] ASC)
);
GO
